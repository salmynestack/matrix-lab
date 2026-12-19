/** Identitas kelompok (data terkoreksi). Dipakai konsisten di seluruh aplikasi. */
export const GROUP = {
  course: 'Analisis Kompleksitas Algoritma',
  semester: 'Semester Ganjil 2026/2027',
  number: 52,
  className: 'IF-49-11',
  lecturerCode: 'OAS',
  members: [
    { name: 'Salmin Zakki Bisyir', nim: '103012530037' },
    { name: 'Dennis Hernian Majid', nim: '103012500115' },
    { name: 'Muhamad Sahruwardi', nim: '103012500194' },
  ],
  topic: 'Perkalian Matriks (Standar vs Divide & Conquer)',
  domain: 'Perbankan & Transaksi',
  title:
    'Analisis Perbandingan Kompleksitas Algoritma Standard Matrix Multiplication dan Strassen pada Pembentukan Matriks Korelasi dan Transformasi Data Transaksi Kartu Kredit',
  datasetName: 'Credit Card Fraud Detection (Kaggle, MLG-ULB)',
  datasetUrl: 'https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud',
} as const;
