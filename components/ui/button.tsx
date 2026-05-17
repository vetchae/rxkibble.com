// /components/ui/button.tsx
import { ButtonHTMLAttributes } from 'react'
import clsx from 'clsx'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  className?: string
}

export const Button = ({ className, ...props }: ButtonProps) => {
  return (
    <button
      {...props}
      className={clsx(
        'bg-blue-500 text-white font-medium rounded-xl px-4 py-2 hover:bg-blue-600 transition',
        className
      )}
    />
  )
}