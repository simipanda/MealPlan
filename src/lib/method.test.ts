import { describe, expect, it } from 'vitest'
import type { Ingredient } from '../types'
import { scaleMethodStep } from './method'

const ingredients: Ingredient[] = [
  { key: 'rice', name: 'Basmati rice', qty: 300, unit: 'g' },
  { key: 'oil', name: 'Olive oil', qty: 2, unit: 'tbsp' },
  { key: 'eggs', name: 'Eggs', qty: 4, unit: 'each', whole: true },
]

function step(text: string, target: number) {
  return scaleMethodStep(text, ingredients, 4, target, 'metric')
}

describe('scaleMethodStep', () => {
  it('writes the scaled amount of an ingredient into the step', () => {
    expect(step('Rinse {rice} rice.', 4)).toBe('Rinse 300g rice.')
    expect(step('Rinse {rice} rice.', 6)).toBe('Rinse 450g rice.')
  })

  it('splits an ingredient used in stages', () => {
    expect(step('Heat {oil*1/2} oil.', 6)).toBe('Heat 1½ tbsp oil.')
  })

  it('scales amounts that are not on the shop list, like water', () => {
    expect(step('Add {300ml} water.', 2)).toBe('Add 150ml water.')
  })

  it('keeps whole items whole', () => {
    expect(step('Beat {eggs} eggs.', 2)).toBe('Beat 2 eggs.')
  })

  it('matches singular and plural to the amount', () => {
    expect(step('Beat {eggs} egg[s].', 2)).toBe('Beat 2 eggs.')
    expect(step('Beat {eggs*1/4} egg[s].', 4)).toBe('Beat 1 egg.')
  })

  it('leaves timings and temperatures alone', () => {
    expect(step('Bake 20 minutes at 200°C.', 6)).toBe('Bake 20 minutes at 200°C.')
  })

  it('fails loudly on a reference to a missing ingredient', () => {
    expect(() => step('Add {salt} salt.', 4)).toThrow(/salt/)
  })
})

it('says "1 onion", not "1 onions", when a small extra rounds away', () => {
  const onion = [{ key: 'onion', name: 'Onion', qty: 1.1, unit: 'each' as const }]
  expect(scaleMethodStep('Chop {onion} onion[s].', onion, 1, 1, 'metric')).toBe('Chop 1 onion.')
})
