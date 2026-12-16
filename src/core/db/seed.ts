import { DEFAULT_CATEGORIES } from '../constants/defaultCategories';
import type { Category } from '../types/category';
import type { Wallet } from '../types/wallet';
import { toLocalISOString } from '../utils/date';
import { dbClient } from './client';

let seeded = false;

export async function seedDatabase(): Promise<void> {
  if (seeded) return;
  await dbClient.init();

  const existingCategories = await dbClient.getAll<Category>('categories');
  if (existingCategories.length === 0) {
    for (const cat of DEFAULT_CATEGORIES) {
      await dbClient.upsert('categories', { ...cat });
    }
  }

  const existingWallets = await dbClient.getAll<Wallet>('wallets');
  if (existingWallets.length === 0) {
    const now = toLocalISOString();
    const starterWallets: Wallet[] = [
      {
        id: 'wal_per_tunai',
        name: 'Tunai Pribadi',
        scope: 'personal',
        type: 'cash',
        balance: 0,
        icon: 'Wallet',
        created_at: now,
      },
      {
        id: 'wal_per_bank',
        name: 'Rekening Bank',
        scope: 'personal',
        type: 'bank',
        balance: 0,
        icon: 'Landmark',
        created_at: now,
      },
      {
        id: 'wal_bus_kas',
        name: 'Kas Usaha',
        scope: 'business',
        type: 'cash',
        balance: 0,
        icon: 'Store',
        created_at: now,
      },
    ];

    for (const wallet of starterWallets) {
      await dbClient.upsert('wallets', { ...wallet });
    }
  }

  seeded = true;
}
