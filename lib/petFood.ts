export type PetFood = {
  id: string
  species: string
  age: string
  manufacturer: string
  diet_form: string
  diet_category: string
  chae_tag: string
  diet_name: string
  struvite_prevention: string
  struvite_dissolution: string
  caox_prevention: string
  kcal_cup_dry: string
  kcal_kg: string
  'moisture (max)': string
  protein_me: string
  fat_me: string
  nfe_me: string
  protein_g: string
  fat_g: string
  nfe_g: string
  crudefiber_g: string
  totaldietaryfiber_g: string
  insolublefiber_g: string
  solublefiber_g: string
  calcium_mg: string
  phosphorus_mg: string
  ca_p: string
  potassium_mg: string
  sodium_mg: string
  chloride_mg: string
  magnesium_mg: string
  copper_mg: string
  zinc_mg: string
  vitamin_a_iu: string
  vitamin_c_mg: string
  vitamin_d_iu: string
  vitamin_e_iu: string
  omega6_mg: string
  omega3_mg: string
  w6_w3: string
  epa_dha_mg: string
  taurine_mg: string
  ingredients: string
  ash_g: string
  ash_af: string
}

export type AllergyIngredient = {
  id: string
  name: string
  nutrition: string
  categ_4: string
}

export type AllergyKey = 'chicken' | 'beef' | 'milk' | 'wheat'

export type NutrientKey = keyof Pick<
  PetFood,
  | 'calcium_mg'
  | 'kcal_kg'
  | 'kcal_cup_dry'
  | 'nfe_g'
  | 'chloride_mg'
  | 'copper_mg'
  | 'crudefiber_g'
  | 'epa_dha_mg'
  | 'fat_g'
  | 'insolublefiber_g'
  | 'magnesium_mg'
  | 'phosphorus_mg'
  | 'potassium_mg'
  | 'protein_g'
  | 'sodium_mg'
  | 'solublefiber_g'
  | 'taurine_mg'
  | 'totaldietaryfiber_g'
  | 'omega3_mg'
  | 'omega6_mg'
  | 'vitamin_a_iu'
  | 'vitamin_c_mg'
  | 'vitamin_d_iu'
  | 'vitamin_e_iu'
  | 'zinc_mg'
>

export type NutrientFilter = {
  key: NutrientKey
  operator: 'min' | 'max'
  value: number
}

export const nutrientOptions: Array<{ key: NutrientKey; label: string; unit: string }> = [
  { key: 'calcium_mg', label: 'Calcium', unit: 'mg/100 kcal' },
  { key: 'kcal_kg', label: 'Caloric density (kcal/kg)', unit: 'kcal/kg' },
  { key: 'kcal_cup_dry', label: 'Caloric density (volume)', unit: 'kcal/cup or can' },
  { key: 'nfe_g', label: 'Carbohydrate (NFE)', unit: 'g/100 kcal' },
  { key: 'chloride_mg', label: 'Chloride', unit: 'mg/100 kcal' },
  { key: 'copper_mg', label: 'Copper', unit: 'mg/100 kcal' },
  { key: 'crudefiber_g', label: 'Crude fiber', unit: 'g/100 kcal' },
  { key: 'epa_dha_mg', label: 'DHA + EPA', unit: 'mg/100 kcal' },
  { key: 'fat_g', label: 'Fat', unit: 'g/100 kcal' },
  { key: 'insolublefiber_g', label: 'Insoluble fiber', unit: 'g/100 kcal' },
  { key: 'magnesium_mg', label: 'Magnesium', unit: 'mg/100 kcal' },
  { key: 'phosphorus_mg', label: 'Phosphorus', unit: 'mg/100 kcal' },
  { key: 'potassium_mg', label: 'Potassium', unit: 'mg/100 kcal' },
  { key: 'protein_g', label: 'Protein', unit: 'g/100 kcal' },
  { key: 'sodium_mg', label: 'Sodium', unit: 'mg/100 kcal' },
  { key: 'solublefiber_g', label: 'Soluble fiber', unit: 'g/100 kcal' },
  { key: 'taurine_mg', label: 'Taurine', unit: 'mg/100 kcal' },
  { key: 'totaldietaryfiber_g', label: 'Total dietary fiber', unit: 'g/100 kcal' },
  { key: 'omega3_mg', label: 'Total omega-3s', unit: 'mg/100 kcal' },
  { key: 'omega6_mg', label: 'Total omega-6s', unit: 'mg/100 kcal' },
  { key: 'vitamin_a_iu', label: 'Vitamin A', unit: 'IU/100 kcal' },
  { key: 'vitamin_c_mg', label: 'Vitamin C', unit: 'mg/100 kcal' },
  { key: 'vitamin_d_iu', label: 'Vitamin D', unit: 'IU/100 kcal' },
  { key: 'vitamin_e_iu', label: 'Vitamin E', unit: 'IU/100 kcal' },
  { key: 'zinc_mg', label: 'Zinc', unit: 'mg/100 kcal' },
]

const conditionLabels: Record<string, string> = {
  'CKD (IRIS stage 1-2)': 'Chronic Kidney Disease, IRIS stage 1-2',
  'CKD (IRIS stage 3-4)': 'Chronic Kidney Disease, IRIS stage 3-4',
  'Chronic enteropathy (IBD)': 'Chronic enteropathy/small bowel diarrhea',
  Colitis: 'Colitis/large bowel diarrhea',
  'Copper hepatopathy': 'Copper-associated hepatopathy',
  'Critical care': 'Critical care/assisted feeding',
  Obesity: 'Obesity/weight loss',
  Arthritis: 'Osteoarthritis',
  'Lymphangiectasia (PLE)': 'Protein-losing enteropathy (PLE)/lymphangiectasia',
  'Urate': 'Urate uroliths',
}

export function displayCondition(condition: string) {
  return conditionLabels[condition] ?? condition
}

export function parseCsv<T extends Record<string, string> = Record<string, string>>(csvText: string): T[] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const text = csvText.replace(/^\uFEFF/, '')

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index]

    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"'
        index += 1
      } else {
        quoted = !quoted
      }
    } else if (char === ',' && !quoted) {
      row.push(cell)
      cell = ''
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[index + 1] === '\n') index += 1
      row.push(cell)
      if (row.some(Boolean)) rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }

  if (cell || row.length) {
    row.push(cell)
    if (row.some(Boolean)) rows.push(row)
  }

  const headers = rows[0] ?? []
  return rows.slice(1).map((cells) => Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? '']))) as T[]
}

export function splitTags(value: string) {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

export function numericValue(food: PetFood, key: NutrientKey) {
  const raw = food[key]
  if (!raw) return null
  const number = Number(String(raw).replace(/,/g, ''))
  return Number.isFinite(number) ? number : null
}

export function formatValue(food: PetFood, key: NutrientKey) {
  const value = numericValue(food, key)
  if (value === null) return '—'
  if (Math.abs(value) >= 100) return Math.round(value).toLocaleString()
  return value.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

export function collectOptions(foods: PetFood[], key: keyof PetFood) {
  return Array.from(new Set(foods.flatMap((food) => splitTags(String(food[key] ?? ''))))).sort((a, b) =>
    displayCondition(a).localeCompare(displayCondition(b)),
  )
}

export function matchesAge(foodAge: string, selectedAge: string) {
  if (!selectedAge || selectedAge === 'Any') return true
  return splitTags(foodAge).includes(selectedAge) || foodAge === 'n/a'
}

export function getAllergenNeedles(ingredients: AllergyIngredient[], allergen: AllergyKey) {
  return ingredients
    .filter((ingredient) => ingredient.categ_4.toLowerCase() === allergen)
    .map((ingredient) => ingredient.name.trim().toLowerCase())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
}

export function findAllergenMatches(food: PetFood, allergyIngredients: AllergyIngredient[], selectedAllergens: AllergyKey[]) {
  const source = food.ingredients.toLowerCase()
  return selectedAllergens.flatMap((allergen) =>
    getAllergenNeedles(allergyIngredients, allergen)
      .filter((needle) => source.includes(needle))
      .map((name) => ({ allergen, name })),
  )
}

export function isAllergySafe(food: PetFood, allergyIngredients: AllergyIngredient[], selectedAllergens: AllergyKey[]) {
  return findAllergenMatches(food, allergyIngredients, selectedAllergens).length === 0
}

export function matchesClinicalHistory(food: PetFood, history: string[]) {
  if (history.includes('pancreatitis')) {
    const tags = splitTags(food.chae_tag)
    const categories = splitTags(food.diet_category)
    if (!tags.includes('Pancreatitis') && !categories.includes('Low Fat')) return false
  }

  if (history.includes('struvite') && food.struvite_prevention !== 'checked' && food.struvite_dissolution !== 'checked') {
    return false
  }

  if (history.includes('caox') && food.caox_prevention !== 'checked') {
    return false
  }

  return true
}

export function rankFood(food: PetFood, condition: string, history: string[] = []) {
  let score = 0
  const categories = splitTags(food.diet_category)
  const tags = splitTags(food.chae_tag)

  if (tags.includes(condition)) score += 100
  if (categories.some((category) => category.toLowerCase() === condition.toLowerCase())) score += 20
  if (condition === 'Obesity' && categories.includes('Weight')) score += 15
  if (condition === 'Diabetes' && categories.includes('Diabetes')) score += 15
  if (condition === 'Arthritis' && categories.includes('Joint')) score += 15
  if (condition === 'Atopic dermatitis' && categories.some((category) => ['Skin', 'Novel protein'].includes(category))) score += 15
  if (condition.includes('CKD') && categories.includes('Kidney')) score += 15
  if (condition === 'Pancreatitis' && categories.includes('Low Fat')) score += 15
  if (food.struvite_prevention === 'checked' || food.struvite_dissolution === 'checked' || food.caox_prevention === 'checked') {
    score += condition.toLowerCase().includes('struvite') || condition.toLowerCase().includes('urate') ? 10 : 0
  }
  if (history.includes('pancreatitis') && splitTags(food.diet_category).includes('Low Fat')) score += 12
  if (history.includes('struvite') && food.struvite_prevention === 'checked') score += 12
  if (history.includes('struvite') && food.struvite_dissolution === 'checked') score += 8
  if (history.includes('caox') && food.caox_prevention === 'checked') score += 12

  return score
}
