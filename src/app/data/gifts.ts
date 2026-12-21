export type GiftStatus = 'delivered' | 'pending' | 'opened' | 'unopened';

export interface Gift {
  id: string;
  from: string;
  to: string;
  item: string;
  time: string;
  status: GiftStatus;
}

export const sentGifts: Gift[] = [
  { id: 'G-1042', from: 'Bat-Erdene', to: 'Saruul', item: 'Flower bouquet', time: '10:42', status: 'delivered' },
  { id: 'G-1041', from: 'Tuvshin', to: 'Oyun', item: 'Gift card ₮50,000', time: '10:31', status: 'pending' },
  { id: 'G-1040', from: 'Saruul', to: 'Naran', item: 'Birthday cake', time: '10:15', status: 'delivered' },
  { id: 'G-1039', from: 'Oyun', to: 'Bat-Erdene', item: 'Coffee voucher', time: '09:58', status: 'delivered' },
];

export const receivedGifts: Gift[] = [
  { id: 'G-1042', from: 'Bat-Erdene', to: 'Saruul', item: 'Flower bouquet', time: '10:42', status: 'opened' },
  { id: 'G-1040', from: 'Saruul', to: 'Naran', item: 'Birthday cake', time: '10:15', status: 'unopened' },
  { id: 'G-1039', from: 'Oyun', to: 'Bat-Erdene', item: 'Coffee voucher', time: '09:58', status: 'opened' },
  { id: 'G-1038', from: 'Tuvshin', to: 'Temuulen', item: 'Chocolate box', time: '09:40', status: 'opened' },
];

export const stats = { sentToday: 1284, receivedToday: 1197, pending: 87 };
