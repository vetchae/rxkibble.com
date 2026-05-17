'use client'

import { Fragment, ReactNode, useEffect, useMemo, useState } from 'react'
import {
  AllergyIngredient,
  AllergyKey,
  PetFood,
  NutrientFilter,
  NutrientKey,
  collectOptions,
  displayCondition,
  findAllergenMatches,
  formatValue,
  isAllergySafe,
  matchesAge,
  matchesClinicalHistory,
  nutrientOptions,
  numericValue,
  parseCsv,
  rankFood,
  splitTags,
} from '@/lib/petFood'

type FlowStep = 'patient' | 'history' | 'allergy' | 'condition' | 'results'

const defaultColumns: NutrientKey[] = ['kcal_kg', 'kcal_cup_dry', 'protein_g', 'fat_g', 'totaldietaryfiber_g', 'crudefiber_g']
const speciesLabels: Record<string, string> = { Dog: 'Canine', Cat: 'Feline' }
const historyOptions = [
  { value: 'pancreatitis', label: 'Pancreatitis' },
  { value: 'struvite', label: 'Struvite' },
  { value: 'caox', label: 'Calcium oxalate' },
]
const allergyOptions: Array<{ value: AllergyKey | 'none'; label: string }> = [
  { value: 'chicken', label: 'Chicken' },
  { value: 'beef', label: 'Beef' },
  { value: 'milk', label: 'Milk' },
  { value: 'wheat', label: 'Wheat' },
  { value: 'none', label: 'None' },
]

export default function Home() {
  const [foods, setFoods] = useState<PetFood[]>([])
  const [allergyIngredients, setAllergyIngredients] = useState<AllergyIngredient[]>([])
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState<FlowStep>('patient')
  const [species, setSpecies] = useState('Dog')
  const [age, setAge] = useState('> 1 year')
  const [historyAnswer, setHistoryAnswer] = useState<'yes' | 'no' | ''>('')
  const [history, setHistory] = useState<string[]>([])
  const [allergies, setAllergies] = useState<AllergyKey[]>([])
  const [condition, setCondition] = useState('')
  const [selectedManufacturers, setSelectedManufacturers] = useState<string[]>([])
  const [selectedDietForms, setSelectedDietForms] = useState<string[]>([])
  const [displayColumns, setDisplayColumns] = useState<NutrientKey[]>(defaultColumns)
  const [nutrientFilters, setNutrientFilters] = useState<NutrientFilter[]>([])
  const [filterDraft, setFilterDraft] = useState<NutrientFilter>({ key: 'protein_g', operator: 'min', value: 0 })
  const [nutrientModal, setNutrientModal] = useState<'filter' | 'display' | null>(null)
  const [sortKey, setSortKey] = useState<NutrientKey | 'rank'>('rank')
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([fetch('/data/pet-foods.csv').then((response) => response.text()), fetch('/data/allergy-ingredients.csv').then((response) => response.text())])
      .then(([foodCsv, allergyCsv]) => {
        setFoods(parseCsv<PetFood>(foodCsv))
        setAllergyIngredients(parseCsv<AllergyIngredient>(allergyCsv))
      })
      .finally(() => setLoading(false))
  }, [])

  const speciesOptions = useMemo(() => collectOptions(foods, 'species'), [foods])
  const ageOptions = useMemo(() => collectOptions(foods, 'age').filter((option) => option !== 'n/a'), [foods])

  const patientMatches = useMemo(() => {
    return foods.filter((food) => food.species === species && matchesAge(food.age, age))
  }, [age, foods, species])

  const allergyExcludedCount = useMemo(() => {
    return patientMatches.filter((food) => !isAllergySafe(food, allergyIngredients, allergies)).length
  }, [allergies, allergyIngredients, patientMatches])

  const conditionPool = useMemo(() => {
    return patientMatches.filter((food) => matchesClinicalHistory(food, history) && isAllergySafe(food, allergyIngredients, allergies))
  }, [allergies, allergyIngredients, history, patientMatches])

  const conditionOptions = useMemo(() => collectOptions(conditionPool, 'chae_tag'), [conditionPool])

  const baseMatches = useMemo(() => {
    return conditionPool.filter((food) => splitTags(food.chae_tag).includes(condition))
  }, [condition, conditionPool])

  const manufacturerOptions = useMemo(() => collectOptions(baseMatches, 'manufacturer'), [baseMatches])
  const dietFormOptions = useMemo(() => collectOptions(baseMatches, 'diet_form'), [baseMatches])

  const results = useMemo(() => {
    const filtered = baseMatches.filter((food) => {
      if (selectedManufacturers.length && !selectedManufacturers.includes(food.manufacturer)) return false
      if (selectedDietForms.length && !selectedDietForms.includes(food.diet_form)) return false
      return nutrientFilters.every((filter) => {
        const value = numericValue(food, filter.key)
        if (value === null) return false
        return filter.operator === 'min' ? value >= filter.value : value <= filter.value
      })
    })

    return filtered
      .map((food) => ({ food, rank: rankFood(food, condition, history) }))
      .sort((a, b) => {
        if (sortKey === 'rank') return sortDirection === 'desc' ? b.rank - a.rank : a.rank - b.rank
        const av = numericValue(a.food, sortKey) ?? Number.NEGATIVE_INFINITY
        const bv = numericValue(b.food, sortKey) ?? Number.NEGATIVE_INFINITY
        return sortDirection === 'desc' ? bv - av : av - bv
      })
  }, [baseMatches, condition, history, nutrientFilters, selectedDietForms, selectedManufacturers, sortDirection, sortKey])

  const selectedConditionLabel = displayCondition(condition)
  const selectedNutrient = nutrientOptions.find((option) => option.key === filterDraft.key)
  const canContinueHistory = historyAnswer === 'no' || (historyAnswer === 'yes' && history.length > 0)

  const startResults = () => {
    setSelectedManufacturers(manufacturerOptions)
    setSelectedDietForms(dietFormOptions)
    setStep('results')
  }

  const resetFlow = () => {
    setStep('patient')
    setHistoryAnswer('')
    setHistory([])
    setAllergies([])
    setCondition('')
    setSelectedManufacturers([])
    setSelectedDietForms([])
    setNutrientFilters([])
    setDisplayColumns(defaultColumns)
    setSortKey('rank')
    setSortDirection('desc')
    setExpandedId(null)
  }

  const toggleHistory = (value: string) => {
    setHistory((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]))
  }

  const toggleAllergy = (value: AllergyKey | 'none') => {
    if (value === 'none') {
      setAllergies([])
      return
    }
    setAllergies((current) => (current.includes(value) ? current.filter((item) => item !== value) : [...current, value]))
  }

  const toggleManufacturer = (manufacturer: string) => {
    setSelectedManufacturers((current) =>
      current.includes(manufacturer) ? current.filter((item) => item !== manufacturer) : [...current, manufacturer],
    )
  }

  const toggleDietForm = (form: string) => {
    setSelectedDietForms((current) => (current.includes(form) ? current.filter((item) => item !== form) : [...current, form]))
  }

  const toggleDisplayColumn = (key: NutrientKey) => {
    setDisplayColumns((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]))
  }

  const sortBy = (key: NutrientKey | 'rank') => {
    if (sortKey === key) {
      setSortDirection((current) => (current === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortKey(key)
      setSortDirection('desc')
    }
  }

  return (
    <main className="min-h-screen bg-[#eef1f4] text-[#23272f]">
      <header className="bg-[#3478b8] text-white shadow-sm">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-4">
            <div className="grid h-11 w-11 place-items-center border border-white/50 text-3xl font-light">R</div>
            <div className="text-2xl font-semibold tracking-wide">RxKibble Nutrition Guide</div>
          </div>
          <nav className="hidden items-center gap-12 text-sm font-semibold uppercase tracking-wide text-white/70 md:flex">
            <span>RxKibble Home</span>
            <span>How It Works</span>
            <span>Contact</span>
          </nav>
        </div>
      </header>

      {step !== 'results' ? (
        <section className="mx-auto max-w-4xl px-6 py-14">
          <div className="rounded bg-white p-8 shadow-lg">
            <Progress step={step} />

            {step === 'patient' && (
              <FlowPanel
                title="Patient profile"
                description="Start with species and age so RxKibble can narrow the food database before clinical screening."
                actionLabel="Next"
                actionDisabled={loading}
                onAction={() => {
                  setCondition('')
                  if (age === '< 1 year') {
                    setHistoryAnswer('')
                    setHistory([])
                    setStep('allergy')
                  } else {
                    setStep('history')
                  }
                }}
              >
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Species">
                    <select value={species} onChange={(event) => setSpecies(event.target.value)} className="input">
                      {speciesOptions.map((option) => (
                        <option key={option} value={option}>
                          {speciesLabels[option] ?? option}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Age">
                    <select value={age} onChange={(event) => setAge(event.target.value)} className="input">
                      {ageOptions.map((option) => (
                        <option key={option} value={option}>
                          {option === '> 1 year' ? 'Greater than 1 year' : 'Less than 1 year'}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </FlowPanel>
            )}

            {step === 'history' && (
              <FlowPanel
                title="Historical risk"
                description="For adult patients, screen for historical pancreatitis or urinary stone risk before current condition matching."
                actionLabel="Next"
                actionDisabled={!canContinueHistory}
                onBack={() => setStep('patient')}
                onAction={() => setStep('allergy')}
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <ChoiceButton selected={historyAnswer === 'yes'} onClick={() => setHistoryAnswer('yes')}>
                    Yes
                  </ChoiceButton>
                  <ChoiceButton
                    selected={historyAnswer === 'no'}
                    onClick={() => {
                      setHistoryAnswer('no')
                      setHistory([])
                    }}
                  >
                    No
                  </ChoiceButton>
                </div>

                {historyAnswer === 'yes' && (
                  <div className="mt-6 grid gap-3 md:grid-cols-3">
                    {historyOptions.map((option) => (
                      <ChoiceButton key={option.value} selected={history.includes(option.value)} onClick={() => toggleHistory(option.value)}>
                        {option.label}
                      </ChoiceButton>
                    ))}
                  </div>
                )}
              </FlowPanel>
            )}

            {step === 'allergy' && (
              <FlowPanel
                title="Food allergies"
                description="Select known allergies. Products containing matching ingredients from the allergy ingredient file will be removed."
                actionLabel="Next"
                onBack={() => setStep(age === '< 1 year' ? 'patient' : 'history')}
                onAction={() => {
                  const firstCondition = conditionOptions[0] ?? ''
                  setCondition((current) => (conditionOptions.includes(current) ? current : firstCondition))
                  setStep('condition')
                }}
              >
                <div className="grid gap-3 md:grid-cols-5">
                  {allergyOptions.map((option) => (
                    <ChoiceButton
                      key={option.value}
                      selected={option.value === 'none' ? allergies.length === 0 : allergies.includes(option.value)}
                      onClick={() => toggleAllergy(option.value)}
                    >
                      {option.label}
                    </ChoiceButton>
                  ))}
                </div>
                <p className="mt-5 text-sm text-gray-500">
                  {allergies.length === 0
                    ? 'No food allergy exclusion is applied.'
                    : `${allergyExcludedCount} product(s) are excluded by ingredient match before disease matching.`}
                </p>
              </FlowPanel>
            )}

            {step === 'condition' && (
              <FlowPanel
                title="Current medical condition"
                description="Choose the current disease condition. This maps directly to the DB chae_tag column."
                actionLabel="Show diet options"
                actionDisabled={!condition}
                onBack={() => setStep('allergy')}
                onAction={startResults}
              >
                {conditionOptions.length > 0 ? (
                  <Field label="Disease condition">
                    <select value={condition} onChange={(event) => setCondition(event.target.value)} className="input">
                      {conditionOptions.map((option) => (
                        <option key={option} value={option}>
                          {displayCondition(option)}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : (
                  <div className="rounded border border-amber-200 bg-amber-50 p-4 text-amber-900">
                    No conditions remain after the current species, age, history, and allergy filters. Go back and broaden the screening inputs.
                  </div>
                )}
              </FlowPanel>
            )}
          </div>
        </section>
      ) : (
        <section className="mx-auto max-w-7xl px-6 py-8">
          <div className="rounded bg-white p-7 shadow-md">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold">{selectedConditionLabel}</h1>
                <p className="mt-4 text-lg leading-7 text-gray-700">
                  Suitable diets are filtered by species, age, diet form, manufacturer, historical risk columns, allergy ingredients, and{' '}
                  <span className="font-semibold">chae_tag</span>.
                </p>
              </div>
              <button type="button" onClick={resetFlow} className="rounded bg-[#f4bf32] px-5 py-3 font-semibold hover:bg-[#e5ae20]">
                Start Over
              </button>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 text-sm">
              <Chip>{speciesLabels[species] ?? species}</Chip>
              <Chip>{age === '> 1 year' ? 'Greater than 1 year' : 'Less than 1 year'}</Chip>
              {history.length ? history.map((item) => <Chip key={item}>{historyOptions.find((option) => option.value === item)?.label}</Chip>) : <Chip>No historical risk filter</Chip>}
              {allergies.length ? allergies.map((item) => <Chip key={item}>No {item}</Chip>) : <Chip>No allergy exclusion</Chip>}
            </div>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-[300px_1fr]">
            <aside className="h-fit rounded bg-white p-6 shadow-md">
              <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold">Filters</h2>
                <button
                  className="text-[#2f79bd]"
                  type="button"
                  onClick={() => {
                    setSelectedManufacturers(manufacturerOptions)
                    setSelectedDietForms(dietFormOptions)
                    setNutrientFilters([])
                  }}
                >
                  Reset
                </button>
              </div>

              <h3 className="mt-5 text-xl font-bold">Manufacturers</h3>
              <div className="mt-3 space-y-2">
                {manufacturerOptions.map((manufacturer) => (
                  <label key={manufacturer} className="flex items-center gap-3 text-lg font-semibold">
                    <input
                      type="checkbox"
                      checked={selectedManufacturers.includes(manufacturer)}
                      onChange={() => toggleManufacturer(manufacturer)}
                      className="h-5 w-5 accent-[#2f79bd]"
                    />
                    {manufacturer}
                  </label>
                ))}
              </div>

              <h3 className="mt-6 text-xl font-bold">Diet form</h3>
              <div className="mt-3 space-y-2">
                {dietFormOptions.map((form) => (
                  <label key={form} className="flex items-center gap-3 text-lg font-semibold">
                    <input type="checkbox" checked={selectedDietForms.includes(form)} onChange={() => toggleDietForm(form)} className="h-5 w-5 accent-[#2f79bd]" />
                    {form}
                  </label>
                ))}
              </div>

              <div className="my-6 border-t border-gray-200" />

              <button type="button" className="outline-button" onClick={() => setNutrientModal('filter')}>
                + Add a Nutritional Filter
              </button>
              <button type="button" className="outline-button mt-4" onClick={() => setNutrientModal('display')}>
                + Add Display-only Nutrients
              </button>

              {nutrientFilters.length > 0 && (
                <div className="mt-5 space-y-2">
                  {nutrientFilters.map((filter, index) => {
                    const nutrient = nutrientOptions.find((option) => option.key === filter.key)
                    return (
                      <div key={`${filter.key}-${index}`} className="flex items-center justify-between rounded border border-gray-200 px-3 py-2">
                        <span className="text-sm">
                          {nutrient?.label} {filter.operator === 'min' ? '>=' : '<='} {filter.value}
                        </span>
                        <button
                          type="button"
                          className="text-gray-500"
                          onClick={() => setNutrientFilters((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                        >
                          x
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </aside>

            <div className="rounded bg-white p-6 shadow-md">
              <div className="mb-5 text-xl text-gray-600">{results.length} Result(s)</div>
              <div className="mb-4 bg-[#fac637] p-4 text-center">
                <p className="font-bold">Product values are for comparison support and require clinical judgment.</p>
                <p className="mt-2 italic text-gray-700">Click a nutrient column to sort the products by that value.</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[1180px] border-collapse text-left">
                  <thead>
                    <tr className="border-b-2 border-gray-200 text-xs uppercase tracking-wide text-[#2f79bd]">
                      <th className="w-[28%] px-4 py-3 text-gray-800">Product</th>
                      <th className="px-4 py-3 text-gray-800">Species</th>
                      <th className="px-4 py-3 text-gray-800">Age</th>
                      <th className="px-4 py-3 text-gray-800">Manufacturer</th>
                      <th className="px-4 py-3 text-gray-800">Diet form</th>
                      <th className="px-4 py-3 text-gray-800">Struvite prevention</th>
                      <th className="px-4 py-3 text-gray-800">Struvite dissolution</th>
                      <th className="px-4 py-3 text-gray-800">CaOx prevention</th>
                      <SortableHeader active={sortKey === 'rank'} direction={sortDirection} onClick={() => sortBy('rank')}>
                        Match
                      </SortableHeader>
                      {displayColumns.map((key) => {
                        const nutrient = nutrientOptions.find((option) => option.key === key)
                        return (
                          <SortableHeader key={key} active={sortKey === key} direction={sortDirection} onClick={() => sortBy(key)}>
                            {nutrient?.label}
                            <span className="block text-[11px] font-normal text-gray-500">{nutrient?.unit}</span>
                          </SortableHeader>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {results.map(({ food, rank }, index) => {
                      const allergenMatches = findAllergenMatches(food, allergyIngredients, allergies)
                      return (
                        <Fragment key={food.id}>
                          <tr className={index % 2 === 0 ? 'bg-gray-100' : 'bg-white'}>
                            <td className="px-4 py-4 align-top">
                              <button type="button" onClick={() => setExpandedId(expandedId === food.id ? null : food.id)} className="text-left text-lg font-semibold text-[#2f79bd]">
                                {food.diet_name}
                              </button>
                              <div className="mt-1 text-sm text-gray-500">{splitTags(food.diet_category).join(', ')}</div>
                            </td>
                            <td className="px-4 py-4 align-top font-semibold">{food.species}</td>
                            <td className="px-4 py-4 align-top font-semibold">{food.age}</td>
                            <td className="px-4 py-4 align-top font-semibold">{food.manufacturer}</td>
                            <td className="px-4 py-4 align-top font-semibold">{food.diet_form}</td>
                            <td className="px-4 py-4 align-top font-semibold">{yesNo(food.struvite_prevention)}</td>
                            <td className="px-4 py-4 align-top font-semibold">{yesNo(food.struvite_dissolution)}</td>
                            <td className="px-4 py-4 align-top font-semibold">{yesNo(food.caox_prevention)}</td>
                            <td className="px-4 py-4 align-top font-semibold">{rank}</td>
                            {displayColumns.map((key) => (
                              <td key={key} className="px-4 py-4 align-top font-semibold">
                                {formatValue(food, key)}
                              </td>
                            ))}
                          </tr>
                          {expandedId === food.id && (
                            <tr className={index % 2 === 0 ? 'bg-gray-100' : 'bg-white'}>
                              <td colSpan={displayColumns.length + 9} className="px-4 pb-5 text-sm leading-6 text-gray-700">
                                <div className="rounded border border-gray-200 bg-white p-4">
                                  <div>
                                    <span className="font-bold">Disease tags:</span> {splitTags(food.chae_tag).map(displayCondition).join(', ')}
                                  </div>
                                  <div className="mt-2">
                                    <span className="font-bold">Allergen check:</span>{' '}
                                    {allergies.length === 0 ? 'No allergy exclusion selected.' : allergenMatches.length === 0 ? 'No selected allergen ingredient detected.' : 'Matched allergen ingredient detected.'}
                                  </div>
                                  <div className="mt-2">
                                    <span className="font-bold">Ingredients:</span> {food.ingredients || 'No ingredient data available.'}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </Fragment>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}

      {nutrientModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 py-10">
          <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-200 px-8 py-6">
              <h2 className="text-4xl font-bold">{nutrientModal === 'filter' ? 'Add a Nutritional Filter' : 'Add Display Only Nutrient'}</h2>
              <button type="button" className="text-4xl font-bold text-gray-500" onClick={() => setNutrientModal(null)}>
                x
              </button>
            </div>

            {nutrientModal === 'filter' ? (
              <div className="space-y-5 px-8 py-7">
                <Field label="Nutrient">
                  <select
                    value={filterDraft.key}
                    onChange={(event) => setFilterDraft((current) => ({ ...current, key: event.target.value as NutrientKey }))}
                    className="input"
                  >
                    {nutrientOptions.map((option) => (
                      <option key={option.key} value={option.key}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <div className="grid gap-5 md:grid-cols-2">
                  <Field label="Rule">
                    <select value={filterDraft.operator} onChange={(event) => setFilterDraft((current) => ({ ...current, operator: event.target.value as 'min' | 'max' }))} className="input">
                      <option value="min">At least</option>
                      <option value="max">At most</option>
                    </select>
                  </Field>
                  <Field label={`Value${selectedNutrient ? ` (${selectedNutrient.unit})` : ''}`}>
                    <input type="number" value={filterDraft.value} onChange={(event) => setFilterDraft((current) => ({ ...current, value: Number(event.target.value) }))} className="input" />
                  </Field>
                </div>
              </div>
            ) : (
              <div className="px-8 py-7">
                <p className="mb-5 text-xl italic text-gray-600">Use these to see nutrient values for comparison without using them as filters.</p>
                <div className="grid gap-3 md:grid-cols-2">
                  {nutrientOptions.map((option) => (
                    <label key={option.key} className="flex items-center gap-3 text-lg font-semibold">
                      <input type="checkbox" checked={displayColumns.includes(option.key)} onChange={() => toggleDisplayColumn(option.key)} className="h-5 w-5 accent-[#2f79bd]" />
                      {option.label}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 border-t border-gray-200 px-8 py-5">
              <button type="button" className="rounded bg-gray-500 px-5 py-3 text-lg font-semibold text-white" onClick={() => setNutrientModal(null)}>
                Close
              </button>
              {nutrientModal === 'filter' && (
                <button
                  type="button"
                  className="rounded bg-[#2f79bd] px-5 py-3 text-lg font-semibold text-white"
                  onClick={() => {
                    setNutrientFilters((current) => [...current, filterDraft])
                    setNutrientModal(null)
                  }}
                >
                  Add
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

function FlowPanel({
  title,
  description,
  children,
  actionLabel,
  actionDisabled = false,
  onBack,
  onAction,
}: {
  title: string
  description: string
  children: ReactNode
  actionLabel: string
  actionDisabled?: boolean
  onBack?: () => void
  onAction: () => void
}) {
  return (
    <div>
      <h1 className="text-center text-4xl font-bold">{title}</h1>
      <p className="mx-auto mt-5 max-w-2xl text-center text-lg leading-7 text-gray-700">{description}</p>
      <div className="mt-10">{children}</div>
      <div className="mt-10 flex justify-between gap-3">
        {onBack ? (
          <button type="button" onClick={onBack} className="rounded border border-gray-300 px-5 py-3 font-semibold text-gray-700 hover:border-[#2f79bd] hover:text-[#2f79bd]">
            Back
          </button>
        ) : (
          <span />
        )}
        <button type="button" disabled={actionDisabled} onClick={onAction} className="rounded bg-[#2f79bd] px-6 py-3 font-semibold text-white hover:bg-[#24639e] disabled:opacity-50">
          {actionLabel}
        </button>
      </div>
    </div>
  )
}

function Progress({ step }: { step: FlowStep }) {
  const steps: Array<{ key: FlowStep; label: string }> = [
    { key: 'patient', label: 'Patient' },
    { key: 'history', label: 'History' },
    { key: 'allergy', label: 'Allergy' },
    { key: 'condition', label: 'Condition' },
  ]
  const activeIndex = steps.findIndex((item) => item.key === step)

  return (
    <div className="mb-8 grid grid-cols-4 gap-2">
      {steps.map((item, index) => (
        <div key={item.key} className={`h-2 rounded ${index <= activeIndex ? 'bg-[#3478b8]' : 'bg-gray-200'}`} aria-label={item.label} />
      ))}
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block font-bold">{label}</span>
      {children}
    </label>
  )
}

function ChoiceButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-14 rounded border px-4 py-3 text-lg font-semibold transition ${
        selected ? 'border-[#2f79bd] bg-[#2f79bd] text-white' : 'border-gray-300 bg-white text-gray-800 hover:border-[#2f79bd]'
      }`}
    >
      {children}
    </button>
  )
}

function SortableHeader({
  active,
  direction,
  onClick,
  children,
}: {
  active: boolean
  direction: 'asc' | 'desc'
  onClick: () => void
  children: ReactNode
}) {
  return (
    <th className="px-4 py-3">
      <button type="button" onClick={onClick} className="text-left font-bold text-[#2f79bd]">
        {children}
        <span className="ml-1 text-gray-400">{active ? (direction === 'desc' ? 'v' : '^') : ''}</span>
      </button>
    </th>
  )
}

function Chip({ children }: { children: ReactNode }) {
  return <span className="rounded bg-[#e8f1fa] px-3 py-1 font-semibold text-[#2f5f8c]">{children}</span>
}

function yesNo(value: string) {
  return value === 'checked' ? 'Yes' : '-'
}
