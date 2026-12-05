import { createContext, useContext } from 'react'

// Context = "canal" que leva o idioma a todos os componentes sem o passar um a um
export const LangCtx = createContext({ lang: 'pt' })

// useL() devolve a função L(pt, en): escolhe o texto conforme o idioma atual
export const useL = () => {
  const { lang } = useContext(LangCtx)
  return (pt, en) => (lang === 'en' ? en : pt)
}
