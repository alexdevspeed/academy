import { NextResponse } from 'next/server'
import { getServiceSupabase } from '@/lib/supabase'

// This endpoint creates the tables if they don't exist
// Call once: GET /api/admin/setup
export async function GET() {
  const supabase = getServiceSupabase()
  
  // Try to query academy_articles - if it fails, tables don't exist
  const { error: testError } = await supabase.from('academy_articles').select('id').limit(1)
  
  if (testError && testError.message.includes('does not exist')) {
    return NextResponse.json({ 
      error: 'Tables do not exist. Please create them in Supabase dashboard SQL editor.',
      sql: `
CREATE TABLE IF NOT EXISTS academy_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text,
  slug text UNIQUE,
  excerpt text,
  content text,
  cover_image text,
  category text,
  tags text[],
  reading_time int,
  featured boolean DEFAULT false,
  published boolean DEFAULT false,
  author text DEFAULT 'SolCex Team',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS academy_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE,
  slug text UNIQUE,
  description text,
  icon text,
  sort_order int DEFAULT 0
);

ALTER TABLE academy_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE academy_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public_read_articles" ON academy_articles FOR SELECT USING (true);
CREATE POLICY "public_read_categories" ON academy_categories FOR SELECT USING (true);
CREATE POLICY "service_all_articles" ON academy_articles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "service_all_categories" ON academy_categories FOR ALL USING (true) WITH CHECK (true);
`
    }, { status: 400 })
  }

  // Seed categories
  const defaultCategories = [
    { name: 'Blockchain', slug: 'blockchain', description: 'Learn about blockchain technology and how it works', icon: '🔗', sort_order: 1 },
    { name: 'Trading', slug: 'trading', description: 'Trading strategies, analysis, and market insights', icon: '📈', sort_order: 2 },
    { name: 'Security', slug: 'security', description: 'Protect your crypto assets and stay safe online', icon: '🔒', sort_order: 3 },
    { name: 'DeFi', slug: 'defi', description: 'Decentralized finance protocols and concepts', icon: '🏦', sort_order: 4 },
    { name: 'Guides', slug: 'guides', description: 'Step-by-step guides for beginners and advanced users', icon: '📚', sort_order: 5 },
    { name: 'Bitcoin', slug: 'bitcoin', description: 'Everything about Bitcoin, the first cryptocurrency', icon: '₿', sort_order: 6 },
  ]

  for (const cat of defaultCategories) {
    await supabase.from('academy_categories').upsert(cat, { onConflict: 'name' })
  }

  // Seed sample articles
  const sampleArticles = [
    {
      title: 'What Is Blockchain Technology?',
      slug: 'what-is-blockchain-technology',
      excerpt: 'A beginner-friendly introduction to blockchain technology and how it powers cryptocurrencies.',
      content: `# What Is Blockchain Technology?\n\nBlockchain technology is a revolutionary system for recording information in a way that makes it difficult or impossible to change, hack, or cheat the system.\n\n## How Does Blockchain Work?\n\nA blockchain is essentially a digital ledger of transactions that is duplicated and distributed across the entire network of computer systems on the blockchain. Each block in the chain contains a number of transactions, and every time a new transaction occurs on the blockchain, a record of that transaction is added to every participant's ledger.\n\n## Key Features of Blockchain\n\n- **Decentralization**: No single entity controls the network\n- **Transparency**: All transactions are visible to network participants\n- **Immutability**: Once recorded, data cannot be altered\n- **Security**: Cryptographic hashing ensures data integrity\n\n## Types of Blockchains\n\n### Public Blockchains\nOpen to anyone who wants to participate. Examples include Bitcoin and Ethereum.\n\n### Private Blockchains\nRestricted to specific organizations or groups.\n\n### Consortium Blockchains\nControlled by a group of organizations rather than a single entity.\n\n## Real-World Applications\n\nBlockchain technology extends far beyond cryptocurrency:\n\n- **Supply Chain Management**: Tracking products from origin to consumer\n- **Healthcare**: Secure sharing of medical records\n- **Voting Systems**: Transparent and tamper-proof elections\n- **Smart Contracts**: Self-executing contracts with predefined rules\n\n## Conclusion\n\nBlockchain technology represents a fundamental shift in how we record, share, and verify information. As the technology continues to evolve, we can expect to see even more innovative applications across various industries.`,
      cover_image: 'https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=800',
      category: 'Blockchain',
      tags: ['blockchain', 'technology', 'beginner', 'decentralization'],
      reading_time: 5,
      featured: true,
      published: true,
    },
    {
      title: 'Understanding Crypto Trading: A Beginner\'s Guide',
      slug: 'understanding-crypto-trading',
      excerpt: 'Learn the basics of cryptocurrency trading, including key concepts, strategies, and risk management.',
      content: `# Understanding Crypto Trading: A Beginner's Guide\n\nCryptocurrency trading has become one of the most popular ways to participate in the digital asset ecosystem. This guide will walk you through the fundamentals.\n\n## What Is Crypto Trading?\n\nCrypto trading involves buying and selling cryptocurrencies on exchanges to profit from price fluctuations. Unlike traditional stock markets, crypto markets operate 24/7.\n\n## Key Concepts\n\n### Order Types\n- **Market Order**: Buy or sell immediately at the current price\n- **Limit Order**: Set a specific price at which you want to buy or sell\n- **Stop-Loss Order**: Automatically sell when the price drops to a certain level\n\n### Trading Pairs\nCryptocurrencies are traded in pairs (e.g., BTC/USDT). The first currency is the base, and the second is the quote currency.\n\n## Basic Strategies\n\n### HODLing\nBuying and holding assets for the long term, regardless of short-term price movements.\n\n### Day Trading\nOpening and closing positions within the same day to capitalize on short-term price movements.\n\n### Swing Trading\nHolding positions for days or weeks to profit from expected price swings.\n\n## Risk Management\n\n- Never invest more than you can afford to lose\n- Use stop-loss orders to limit potential losses\n- Diversify your portfolio across multiple assets\n- Start with small positions as you learn\n\n## Getting Started on SolCex\n\n1. Create your SolCex account\n2. Complete identity verification\n3. Deposit funds\n4. Start with small trades to learn the platform\n5. Gradually increase position sizes as you gain experience\n\n## Conclusion\n\nCrypto trading offers exciting opportunities but comes with significant risks. Education, patience, and disciplined risk management are key to long-term success.`,
      cover_image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=800',
      category: 'Trading',
      tags: ['trading', 'beginner', 'strategies', 'risk-management'],
      reading_time: 6,
      featured: false,
      published: true,
    },
    {
      title: 'How to Secure Your Cryptocurrency',
      slug: 'how-to-secure-your-cryptocurrency',
      excerpt: 'Essential security tips to protect your crypto assets from hackers and scams.',
      content: `# How to Secure Your Cryptocurrency\n\nWith the increasing value and popularity of cryptocurrencies, security has never been more important. Here's how to protect your digital assets.\n\n## Common Threats\n\n### Phishing Attacks\nFraudulent emails or websites designed to steal your login credentials.\n\n### Malware\nSoftware designed to gain unauthorized access to your devices and wallets.\n\n### Social Engineering\nManipulation techniques used to trick you into revealing sensitive information.\n\n## Essential Security Practices\n\n### 1. Use Strong, Unique Passwords\n- Use a password manager\n- Enable two-factor authentication (2FA)\n- Never reuse passwords across platforms\n\n### 2. Hardware Wallets\nFor significant holdings, use a hardware wallet like Ledger or Trezor. These keep your private keys offline and away from potential hackers.\n\n### 3. Backup Your Seed Phrase\n- Write it down on paper (never digitally)\n- Store in a secure, fireproof location\n- Consider using a metal backup for durability\n- Never share your seed phrase with anyone\n\n### 4. Be Wary of Scams\n- If it sounds too good to be true, it probably is\n- Verify URLs before entering credentials\n- Don't click suspicious links in emails or messages\n- Official support will never ask for your private keys\n\n### 5. Keep Software Updated\n- Update your wallet software regularly\n- Keep your operating system patched\n- Use reputable antivirus software\n\n## Exchange Security\n\nWhen using exchanges like SolCex:\n- Enable all available security features\n- Use withdrawal whitelists\n- Set up anti-phishing codes\n- Regularly review account activity\n\n## Conclusion\n\nSecurity in crypto is your responsibility. By following these best practices, you can significantly reduce the risk of losing your assets to theft or fraud.`,
      cover_image: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=800',
      category: 'Security',
      tags: ['security', 'wallets', 'protection', 'best-practices'],
      reading_time: 5,
      featured: false,
      published: true,
    },
    {
      title: 'Introduction to DeFi: Decentralized Finance Explained',
      slug: 'introduction-to-defi',
      excerpt: 'Discover what DeFi is, how it works, and why it\'s transforming the financial landscape.',
      content: `# Introduction to DeFi: Decentralized Finance Explained\n\nDecentralized Finance, or DeFi, represents one of the most exciting developments in the blockchain space. It aims to recreate traditional financial systems using decentralized technology.\n\n## What Is DeFi?\n\nDeFi refers to financial services built on blockchain networks that operate without traditional intermediaries like banks or brokerages. Instead, they use smart contracts — self-executing programs on the blockchain.\n\n## Core DeFi Concepts\n\n### Lending and Borrowing\nPlatforms like Aave and Compound allow users to lend their crypto assets and earn interest, or borrow against their holdings.\n\n### Decentralized Exchanges (DEXs)\nDEXs like Uniswap enable peer-to-peer trading without a centralized authority.\n\n### Yield Farming\nProviding liquidity to DeFi protocols in exchange for rewards, often in the form of governance tokens.\n\n### Staking\nLocking up tokens to support network operations and earn rewards.\n\n## Benefits of DeFi\n\n- **Accessibility**: Anyone with an internet connection can participate\n- **Transparency**: All transactions are visible on the blockchain\n- **Composability**: DeFi protocols can be combined like building blocks\n- **No intermediaries**: Reduced fees and faster transactions\n\n## Risks to Consider\n\n- **Smart Contract Bugs**: Code vulnerabilities can lead to loss of funds\n- **Impermanent Loss**: Providing liquidity can result in losses\n- **Regulatory Uncertainty**: The regulatory landscape is still evolving\n- **Complexity**: DeFi can be confusing for newcomers\n\n## Getting Started with DeFi\n\n1. Learn the basics of blockchain and crypto\n2. Set up a Web3 wallet (like MetaMask or Phantom)\n3. Start with small amounts to understand the mechanics\n4. Research protocols thoroughly before depositing funds\n5. Use SolCex Savings for a simpler DeFi experience\n\n## Conclusion\n\nDeFi is reshaping finance by making it more open, transparent, and accessible. While risks exist, the potential for innovation is enormous.`,
      cover_image: 'https://images.unsplash.com/photo-1620321023374-d1a68fbc720d?w=800',
      category: 'DeFi',
      tags: ['defi', 'decentralized-finance', 'smart-contracts', 'yield-farming'],
      reading_time: 6,
      featured: false,
      published: true,
    },
    {
      title: 'Bitcoin: The Digital Gold of the 21st Century',
      slug: 'bitcoin-digital-gold',
      excerpt: 'Explore Bitcoin\'s history, technology, and why it\'s often called digital gold.',
      content: `# Bitcoin: The Digital Gold of the 21st Century\n\nBitcoin, created in 2009 by the pseudonymous Satoshi Nakamoto, has grown from an obscure digital experiment to a globally recognized asset class.\n\n## The Birth of Bitcoin\n\nBitcoin was introduced through a whitepaper titled "Bitcoin: A Peer-to-Peer Electronic Cash System" published in October 2008. The first block (genesis block) was mined on January 3, 2009.\n\n## How Bitcoin Works\n\n### Mining\nBitcoin uses a Proof of Work consensus mechanism. Miners compete to solve complex mathematical puzzles to validate transactions and add new blocks.\n\n### Supply Cap\nBitcoin has a fixed supply of 21 million coins, making it inherently scarce — similar to gold.\n\n### Halving\nApproximately every four years, the mining reward is cut in half, reducing the rate of new Bitcoin creation.\n\n## Why "Digital Gold"?\n\n- **Scarcity**: Fixed supply of 21 million\n- **Durability**: Exists on an indestructible network\n- **Portability**: Can be sent anywhere in minutes\n- **Divisibility**: Can be divided into 100 million satoshis\n- **Store of Value**: Increasingly used as a hedge against inflation\n\n## Bitcoin's Impact\n\nBitcoin has:\n- Sparked the entire cryptocurrency industry\n- Been adopted as legal tender in El Salvador\n- Attracted institutional investment from major corporations\n- Inspired thousands of alternative cryptocurrencies\n\n## How to Buy Bitcoin on SolCex\n\n1. Sign up for a SolCex account\n2. Complete verification\n3. Deposit funds via bank transfer or card\n4. Navigate to the BTC/USDT trading pair\n5. Place your order\n\n## Conclusion\n\nBitcoin continues to evolve and mature as an asset class. Whether you view it as digital gold, a payment system, or a technological revolution, its impact on the financial world is undeniable.`,
      cover_image: 'https://images.unsplash.com/photo-1518546305927-5a555bb7020d?w=800',
      category: 'Bitcoin',
      tags: ['bitcoin', 'digital-gold', 'cryptocurrency', 'mining'],
      reading_time: 5,
      featured: false,
      published: true,
    },
  ]

  for (const article of sampleArticles) {
    await supabase.from('academy_articles').upsert(article, { onConflict: 'slug' })
  }

  return NextResponse.json({ success: true, message: 'Database seeded successfully' })
}
