'use client'
import Link from 'next/link'
import { useState } from 'react'

const navLinks = [
  { label: 'Market', href: 'https://www.solcex.cc/en_US/market' },
  { label: 'Trade', href: 'https://www.solcex.cc/en_US/trade' },
  { label: 'Launchpad', href: 'https://www.solcex.cc/en_US/launchpad' },
  { label: 'Staking', href: 'https://www.solcex.cc/en_US/staking' },
  { label: 'On/Off Ramp', href: 'https://www.solcex.cc/en_US/ramp' },
  { label: 'Convert', href: 'https://www.solcex.cc/en_US/convert' },
  { label: 'Savings', href: 'https://www.solcex.cc/en_US/savings' },
]

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  return (
    <header className="bg-dark-bg border-b border-gray-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2">
            <img src="https://solcex-pu.s3.ap-northeast-1.amazonaws.com/1794/upload/e317a0020cbe9529841c7b73e065d997.png" alt="SolCex" className="h-8" />
          </Link>
          <nav className="hidden lg:flex items-center gap-6">
            {navLinks.map(l => (
              <a key={l.label} href={l.href} className="text-sm text-gray-400 hover:text-white transition">{l.label}</a>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/admin" className="text-sm text-gray-400 hover:text-white transition hidden sm:block">Admin</Link>
          <a href="https://www.solcex.cc/en_US/login" className="text-sm text-gray-300 hover:text-white transition">Log In</a>
          <a href="https://www.solcex.cc/en_US/register" className="bg-solcex-purple hover:bg-solcex-purple-hover text-white text-sm px-4 py-2 rounded-lg transition">Sign Up</a>
          <button className="lg:hidden text-gray-400" onClick={() => setMenuOpen(!menuOpen)}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
        </div>
      </div>
      {menuOpen && (
        <nav className="lg:hidden border-t border-gray-800 px-4 py-3 space-y-2">
          {navLinks.map(l => (
            <a key={l.label} href={l.href} className="block text-sm text-gray-400 hover:text-white">{l.label}</a>
          ))}
        </nav>
      )}
    </header>
  )
}
