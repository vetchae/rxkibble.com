import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#eef1f4] px-6 text-center">
      <div>
        <h1 className="text-4xl font-bold text-[#23272f]">Page not found</h1>
        <p className="mt-4 text-lg text-gray-600">Return to the RxKibble Nutrition Guide to search therapeutic diets.</p>
        <Link className="mt-6 inline-block rounded bg-[#2f79bd] px-5 py-3 font-semibold text-white" href="/">
          Go home
        </Link>
      </div>
    </main>
  )
}
