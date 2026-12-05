# Purrfect Habits (React + Supabase)

## Como correr no teu computador
1. Instala o Node.js (https://nodejs.org, versão LTS).
2. Nesta pasta, no terminal: `npm install`
3. Depois: `npm run dev` e abre o endereço que aparecer (normalmente http://localhost:5173).

## Ligação ao Supabase
O ficheiro `.env` já tem o URL e a chave pública do projeto `purrfect-habits`.
No painel do Supabase, em Authentication > Providers > Email, podes desligar
"Confirm email" durante os testes.

## Publicar
`npm run build` cria a pasta `dist/`. Podes arrastá-la para o Netlify
ou ligar o repositório ao Vercel. Nas definições do site, adiciona as variáveis
VITE_SUPABASE_URL e VITE_SUPABASE_KEY. No Supabase, em Authentication > URL Configuration,
coloca o endereço final do site em "Site URL".
