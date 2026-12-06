// RUT chileno: cuerpo numérico + dígito verificador (módulo 11, 10 = K, 11 = 0).
export const limpiarRut = (rut: string) => rut.replace(/[^0-9kK]/g, '').toUpperCase()

function digitoVerificador(cuerpo: string) {
  let suma = 0
  let factor = 2
  for (const c of [...cuerpo].reverse()) {
    suma += Number(c) * factor
    factor = factor === 7 ? 2 : factor + 1
  }
  const r = 11 - (suma % 11)
  return r === 11 ? '0' : r === 10 ? 'K' : String(r)
}

export function rutValido(rut: string) {
  const limpio = limpiarRut(rut)
  if (limpio.length < 2) return false
  const cuerpo = limpio.slice(0, -1)
  return /^\d+$/.test(cuerpo) && digitoVerificador(cuerpo) === limpio.slice(-1)
}

// Formatea mientras se escribe: "45238717" -> "4.523.871-7".
export function formatearRut(rut: string) {
  const limpio = limpiarRut(rut).slice(0, 9)
  if (limpio.length < 2) return limpio
  const cuerpo = limpio.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${cuerpo}-${limpio.slice(-1)}`
}
