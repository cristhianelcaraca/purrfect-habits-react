import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { supabase } from "./supabase";
import { LangCtx, useL } from "./i18n";
import { DEFAULTS, PRIZES, key, pad, streakOf, hname } from "./data";
import Auth from "./Auth";
import Mochi from "./Mochi";
import { meow } from "./meow";
import { Today, Week, Month, Stats, Goals } from "./Views";

const PETS = [
  [
    "Purrrr! Festas aumentam a produtividade em 200%! 😻",
    "Purrrr! Cuddles boost productivity by 200%! 😻",
  ],
  [
    "Miau! Os gatos dormem 16h por dia… tu só precisas de 8! 😴",
    "Meow! Cats sleep 16 hours a day… you only need 8! 😴",
  ],
  [
    "Estás a arrasar! Continua e ganhamos mais petiscos! 🐟",
    "You’re crushing it! Keep going and we’ll earn more treats! 🐟",
  ],
  [
    "Já bebeste água hoje? Não me obrigues a miar! 💧",
    "Have you had water today? Don’t make me meow! 💧",
  ],
];
// As consultas do Supabase só são enviadas quando alguém "pede o resultado" (.then ou await).
// Por isso passamos todas as gravações por aqui, para garantir que são mesmo executadas.
const run = (q) =>
  q.then(({ error }) => {
    if (error) console.error("Supabase:", error.message);
  });

const TABS = [
  ["today", "✅", "Hoje", "Today"],
  ["week", "📊", "Semana", "Week"],
  ["month", "📅", "Mês", "Month"],
  ["stats", "📈", "Stats", "Stats"],
  ["cfg", "🎯", "Metas", "Goals"],
];

/* ---------- App: decide entre login e painel, conforme a sessão ---------- */
export default function App() {
  const [lang, setLang] = useState(
    () =>
      localStorage.getItem("ph_lang") ||
      (navigator.language.startsWith("pt") ? "pt" : "en"),
  );
  const [session, setSession] = useState(undefined); // undefined = ainda a verificar

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    // Fica a "ouvir" logins e logouts
    const { data } = supabase.auth.onAuthStateChange((_event, s) =>
      setSession(s),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  const toggleLang = () => {
    const n = lang === "en" ? "pt" : "en";
    setLang(n);
    localStorage.setItem("ph_lang", n);
    document.documentElement.lang = n === "en" ? "en" : "pt-PT";
  };

  return (
    <LangCtx.Provider value={{ lang }}>
      {session === undefined ? null : session ? (
        <Dashboard user={session.user} toggleLang={toggleLang} />
      ) : (
        <Auth toggleLang={toggleLang} />
      )}
    </LangCtx.Provider>
  );
}

/* ---------- Dashboard: carrega os dados do Supabase e gere tudo ---------- */
function Dashboard({ user, toggleLang }) {
  const L = useL();
  const [data, setData] = useState(null); // { profile, settings, custom, logs }
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState("today");
  const [day, setDay] = useState(() => key(new Date())); // dia que está a ser editado
  const [mood, setMood] = useState("normal");
  const [speech, setSpeech] = useState("");
  const timer = useRef();
  const live = useRef({}); // guarda sempre os valores mais recentes (usado pelos lembretes)

  const say = (m, msg) => {
    setMood(m);
    if (msg) setSpeech(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMood("normal"), 3500);
  };
  live.current = { data, L, say };

  // 1) Ao abrir: vai buscar tudo à base de dados e o Mochi dá as boas-vindas
  useEffect(() => {
    (async () => {
      const since = new Date();
      since.setDate(since.getDate() - 90); // últimos 90 dias
      const [p, s, c, l] = await Promise.all([
        supabase.from("profiles").select("*").single(),
        supabase.from("settings").select("*").single(),
        supabase.from("custom_habits").select("*").order("created_at"),
        supabase
          .from("habit_logs")
          .select("habit_id,day")
          .gte("day", key(since))
          .limit(1000),
      ]);
      if (!p.data || !s.data) return setFailed(true);
      const logs = {};
      (l.data || []).forEach((r) =>
        (logs[r.day] = logs[r.day] || []).push(r.habit_id),
      );
      const custom = (c.data || []).map((h) => ({
        ...h,
        cat: h.category,
        custom: true,
      }));
      const first = s.data.visits === 0;
      setData({
        profile: p.data,
        settings: { ...s.data, visits: s.data.visits + 1 },
        custom,
        logs,
      });
      run(
        supabase
          .from("settings")
          .update({ visits: s.data.visits + 1 })
          .eq("user_id", user.id),
      );

      const h = new Date().getHours(),
        st = streakOf(logs),
        name = p.data.name.split(" ")[0];
      const g =
        h < 12
          ? L("Bom dia", "Good morning")
          : h < 19
            ? L("Boa tarde", "Good afternoon")
            : L("Boa noite", "Good evening");
      say(
        "happy",
        first
          ? L(
              `${g}, ${name}! Eu sou o Mochi, o teu treinador de hábitos! Vamos começar? 🐾`,
              `${g}, ${name}! I’m Mochi, your habit coach! Shall we start? 🐾`,
            )
          : st > 0
            ? L(
                `${g}, ${name}! Tens ${st} dia${st > 1 ? "s" : ""} seguidos 🔥 Faltam ${21 - (st % 21)} para o bónus de 21 dias!`,
                `${g}, ${name}! You have a ${st}-day streak 🔥 ${21 - (st % 21)} to go for the 21-day bonus!`,
              )
            : L(
                `${g}, ${name}! Vamos começar uma nova sequência hoje? 🐾`,
                `${g}, ${name}! Shall we start a new streak today? 🐾`,
              ),
      );
    })();
  }, []);

  // 2) Lembretes: de 15 em 15 segundos vê se há algum para a hora atual
  useEffect(() => {
    let last = "";
    const id = setInterval(() => {
      const { data: d, L: l, say: sy } = live.current;
      if (!d) return;
      const n = new Date(),
        t = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
      if (last === t + key(n)) return;
      last = t + key(n);
      [...DEFAULTS, ...d.custom]
        .filter(
          (h) =>
            d.settings.reminders[h.id] === t &&
            !(d.logs[key(n)] || []).includes(h.id),
        )
        .forEach((h) => {
          sy(
            "wink",
            l("Miau! Está na hora de: ", "Meow! It’s time for: ") + hname(h, l),
          );
          if ("Notification" in window && Notification.permission === "granted")
            new Notification("Purrfect Habits", { body: hname(h, l) });
        });
    }, 15000);
    return () => clearInterval(id);
  }, []);

  if (failed)
    return (
      <div className="p-8 text-center font-bold">
        {L(
          "Não foi possível carregar os teus dados.",
          "Could not load your data.",
        )}{" "}
        <button className="underline" onClick={() => supabase.auth.signOut()}>
          {L("Sair", "Log out")}
        </button>
      </div>
    );
  if (!data) return <div className="p-8 text-center text-4xl idle">🐱</div>;

  const { profile, settings, custom, logs } = data;
  const habits = [...DEFAULTS, ...custom];
  const xp = settings.xp,
    lv = Math.floor(xp / 200) + 1;

  // Atualiza o ecrã de imediato e grava as definições no Supabase
  const patch = (p) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...p } }));
    return run(supabase.from("settings").update(p).eq("user_id", user.id));
  };

  // Marcar / desmarcar um hábito de hoje
  async function toggle(id) {
    const k = day,
      todayKey = key(new Date()),
      cur = logs[k] || [],
      has = cur.includes(id);
    const nl = {
      ...logs,
      [k]: has ? cur.filter((x) => x !== id) : [...cur, id],
    };
    setData((d) => ({ ...d, logs: nl }));
    const p = { xp: Math.max(0, xp + (has ? -10 : 10)) };

    if (has) {
      await supabase
        .from("habit_logs")
        .delete()
        .eq("habit_id", id)
        .eq("day", k);
    } else {
      run(supabase.from("habit_logs").insert({ habit_id: id, day: k })); // user_id é preenchido pela base de dados
      const pz =
        k === todayKey
          ? PRIZES[Math.floor(Math.random() * PRIZES.length)]
          : null; // prémio só para hoje
      if (pz)
        p.prizes = {
          ...settings.prizes,
          [pz[0]]: (settings.prizes[pz[0]] || 0) + 1,
        };
      if (pz) confetti({ particleCount: 60, spread: 70, origin: { y: 0.7 } });
      say(
        "happy",
        pz
          ? L(
              `MIAU-ravilhoso! Ganhaste um prémio: ${pz[1].toLowerCase()} ${pz[0]}`,
              `PURR-fect! You won a prize: ${pz[2].toLowerCase()} ${pz[0]}`,
            )
          : L("Registo atualizado! +10 XP 🐾", "Entry updated! +10 XP 🐾"),
      );
      const s = streakOf(nl);
      if (s > 0 && s % 21 === 0 && !settings.bonus[todayKey]) {
        // bónus de 21 dias
        p.bonus = { ...settings.bonus, [todayKey]: 1 };
        p.xp += 100;
        confetti({ particleCount: 200, spread: 100, origin: { y: 0.6 } });
        say(
          "happy",
          L(
            `🏆 ${s} dias seguidos! Bónus de +100 XP!`,
            `🏆 ${s} days in a row! +100 XP bonus!`,
          ),
        );
      }
    }
    patch(p);
  }

  async function addHabit(h) {
    const { data: r } = await supabase
      .from("custom_habits")
      .insert(h)
      .select()
      .single();
    if (r) {
      setData((d) => ({
        ...d,
        custom: [...d.custom, { ...r, cat: r.category, custom: true }],
      }));
      say(
        "wink",
        L(
          "Novo hábito criado! Vamos a isso! 🚀",
          "New habit created! Let’s go! 🚀",
        ),
      );
    }
  }
  async function delHabit(id) {
    await supabase.from("custom_habits").delete().eq("id", id);
    setData((d) => ({ ...d, custom: d.custom.filter((h) => h.id !== id) }));
  }
  const setGoal = (field, v, max) =>
    patch({ [field]: Math.max(1, Math.min(max, +v || 1)) });
  const setRem = (id, v) => {
    const r = { ...settings.reminders };
    v ? (r[id] = v) : delete r[id];
    patch({ reminders: r });
  };
  const pet = () => {
    meow();
    const p = PETS[Math.floor(Math.random() * PETS.length)];
    say(Math.random() > 0.5 ? "happy" : "wink", L(...p));
  };

  const views = {
    today: (
      <Today
        day={day}
        setDay={setDay}
        habits={habits}
        logs={logs}
        goal={settings.daily_goal}
        rem={settings.reminders}
        onToggle={toggle}
        onAdd={addHabit}
        onDelete={delHabit}
      />
    ),
    week: (
      <Week
        habits={habits}
        logs={logs}
        daily={settings.daily_goal}
        weekly={settings.weekly_goal}
      />
    ),
    month: (
      <Month
        habits={habits}
        logs={logs}
        daily={settings.daily_goal}
        onEdit={(d) => {
          setDay(d);
          setTab("today");
        }}
      />
    ),
    stats: (
      <Stats habits={habits} logs={logs} xp={xp} prizes={settings.prizes} />
    ),
    cfg: (
      <Goals
        habits={habits}
        settings={settings}
        onGoal={setGoal}
        onRem={setRem}
      />
    ),
  };

  return (
    <div className="pb-28">
      <header className="sticky top-0 z-30 bg-cream/90 backdrop-blur border-b-2 border-ink">
        <div className="max-w-3xl mx-auto px-3 h-16 flex items-center justify-between gap-2">
          <span className="font-display font-bold text-xl">
            🐾 Purrfect<span className="text-lavender-dark">Habits</span>
          </span>
          <div className="flex items-center gap-1.5 text-sm font-display font-bold">
            <span className="bg-coral-light px-2.5 py-1 rounded-full border-2 border-ink">
              🔥 {streakOf(logs)} d
            </span>
            <span className="bg-sunny-light px-2.5 py-1 rounded-full border-2 border-ink">
              ⚡ {xp}
            </span>
            <button
              onClick={toggleLang}
              className="px-2 py-1 rounded-full border-2 border-ink bg-white text-xs"
            >
              {L("🌐 EN", "🌐 PT")}
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              aria-label={L("Sair", "Log out")}
              className="px-2 py-1 rounded-full border-2 border-ink bg-white"
            >
              ⎋
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-3 pt-5 space-y-5">
        <section className="bg-gradient-to-br from-lavender-light via-white to-sunny-light/40 border-2 border-ink shadow-neo rounded-3xl p-4 flex items-center gap-3">
          <button
            onClick={pet}
            aria-label={L("Fazer festas ao Mochi", "Cuddle Mochi")}
            className="shrink-0 text-center touch-manipulation"
          >
            <Mochi
              key={mood + speech}
              mood={mood}
              className={`w-28 h-28 sm:w-36 sm:h-36 ${mood === "normal" ? "idle" : "happy"}`}
            />
            <span className="text-xs font-bold bg-white px-2 py-0.5 rounded-full border border-ink">
              {L("✨ Festas!", "✨ Cuddle!")}
            </span>
          </button>
          <div className="flex-1 min-w-0">
            <p className="font-display font-bold text-sm mb-1">
              🏆 {L("Nível", "Level")} {lv} · {xp % 200}/200 XP
            </p>
            <div className="h-3 bg-white rounded-full border-2 border-ink overflow-hidden mb-2">
              <div
                className="h-full bg-lavender transition-all"
                style={{ width: (xp % 200) / 2 + "%" }}
              />
            </div>
            <p className="bg-white border-2 border-ink rounded-2xl p-3 text-sm font-semibold leading-snug">
              {speech}
            </p>
          </div>
        </section>
        <div>{views[tab]}</div>
      </main>

      <nav
        className="fixed bottom-0 inset-x-0 z-30 bg-cream border-t-2 border-ink"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="max-w-3xl mx-auto grid grid-cols-5">
          {TABS.map(([id, icon, pt, en]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`py-2 flex flex-col items-center text-[11px] font-bold ${tab === id ? "bg-lavender-light text-lavender-dark" : ""}`}
            >
              <span className="text-xl">{icon}</span>
              {L(pt, en)}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
