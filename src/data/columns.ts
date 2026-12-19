/** Kolom resmi creditcard.csv (Kaggle, MLG-ULB). Tidak ada kolom lain yang dikarang. */
export const PCA_COLUMNS = Array.from({ length: 28 }, (_, i) => `V${i + 1}`);
export const EXPECTED_COLUMNS = ['Time', ...PCA_COLUMNS, 'Amount', 'Class'] as const;
export const NUMERIC_FEATURES = ['Time', ...PCA_COLUMNS, 'Amount'];
export const CLASS_COLUMN = 'Class';

export interface ColumnInfo {
  name: string;
  type: string;
  description: string;
}

export const COLUMN_INFO: ColumnInfo[] = [
  { name: 'Time', type: 'numerik (detik)', description: 'Selisih waktu (detik) antara transaksi ini dan transaksi pertama dalam dataset.' },
  {
    name: 'V1 – V28',
    type: 'numerik (kontinu)',
    description: 'Komponen hasil transformasi PCA terhadap fitur asli yang dirahasiakan pemilik data. Makna bisnis tiap komponen tidak dipublikasikan.',
  },
  { name: 'Amount', type: 'numerik (nominal)', description: 'Nominal transaksi. Satuan mata uang tidak disebutkan oleh sumber data.' },
  { name: 'Class', type: 'kategori (0/1)', description: 'Label transaksi: 0 = normal, 1 = fraud. Bukan kategori merchant.' },
];
