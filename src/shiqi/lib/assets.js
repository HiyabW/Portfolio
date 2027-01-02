import { createContext, useContext } from 'react'

// Everything built at load: geometry by part, plus the materials as `m`.
export const Assets = createContext(null)
export const useAssets = () => useContext(Assets)
// image imports are plain URLs in Vite and { src } in Next.js
export const url = (i) => (typeof i === 'string' ? i : i.src)
