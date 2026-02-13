export default function Footer() {
  return (
    <footer className="bg-dark-bg border-t border-gray-800 mt-16">
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <img src="https://solcex-pu.s3.ap-northeast-1.amazonaws.com/1794/upload/e317a0020cbe9529841c7b73e065d997.png" alt="SolCex" className="h-6" />
            <span className="text-gray-500 text-sm">© 2026 SolCex. All rights reserved.</span>
          </div>
          <div className="flex gap-6 text-sm text-gray-400">
            <a href="https://www.solcex.cc/en_US/cms/Terms_of_Use" className="hover:text-white transition">Terms of Service</a>
            <a href="https://www.solcex.cc/en_US/cms/privacy" className="hover:text-white transition">Privacy Policy</a>
            <a href="https://www.solcex.cc" className="hover:text-white transition">SolCex.cc</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
