import { ref, watch, type Ref } from 'vue'

type UseLocalStorageNumberOptions = {
  key: string
  defaultValue: number
  min?: number
  max?: number
  precision?: number
}

//保留小数
function roundToPrecision(value: number, precision: number) {
  //10 的 precision 次方
  const factor = 10 ** precision
  //把 value * factor 四舍五入成最接近的整数
  return Math.round(value * factor) / factor
}

function clamp(value: number, min?: number, max?: number) {
  let result = value
  //Math.max 返回 两个数中较大的那个
  // Math.min 同理
  if (typeof min === 'number') result = Math.max(min, result)
  if (typeof max === 'number') result = Math.min(max, result)
  return result
}

//创建一个“带约束的 number 响应式变量”，并自动同步到 localStorage
export function useLocalStorageNumber(options: UseLocalStorageNumberOptions): Ref<number> {
  const { key, defaultValue, min, max, precision = 0 } = options

  const normalize = (value: number) => {
    //isFinite 判断 value 是不是一个“有限的数字”
    if (!Number.isFinite(value)) return defaultValue
    const limited = clamp(value, min, max)
    return roundToPrecision(limited, precision)
  }

  const load = () => {
    try {
      const raw = localStorage.getItem(key)
      if (!raw) return normalize(defaultValue)
        //Number(raw) 把 raw（字符串）转换成数字（number）
      return normalize(Number(raw))
    } catch {
      return normalize(defaultValue)
    }
  }

  const state = ref<number>(load())
  
  //next 就是 state “变化之后的新值”
  watch(state, (next) => {
    const normalized = normalize(next)
    if (normalized !== next) {
      state.value = normalized
      return
    }
    try {
      localStorage.setItem(key, String(normalized))
    } catch {
      // ignore write failure
    }
  })

  return state
}
