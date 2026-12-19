/**
 * Daftar pustaka (format IEEE). Judul, penulis, tahun, dan DOI telah diperiksa terhadap
 * katalog/penerbit. Hanya sumber yang dipakai dalam pembahasan yang dicantumkan.
 */
export interface Reference {
  id: string;
  text: string;
  url?: string;
}

export const REFERENCES: Reference[] = [
  {
    id: 'clrs',
    text: 'T. H. Cormen, C. E. Leiserson, R. L. Rivest, dan C. Stein, Introduction to Algorithms, 4th ed. Cambridge, MA, USA: MIT Press, 2022.',
  },
  {
    id: 'strassen',
    text: 'V. Strassen, "Gaussian elimination is not optimal," Numerische Mathematik, vol. 13, pp. 354–356, 1969, doi: 10.1007/BF02165411.',
    url: 'https://doi.org/10.1007/BF02165411',
  },
  {
    id: 'higham',
    text: 'N. J. Higham, Accuracy and Stability of Numerical Algorithms, 2nd ed. Philadelphia, PA, USA: SIAM, 2002 (Bab 23: Fast Matrix Multiplication).',
  },
  {
    id: 'huss',
    text: 'S. Huss-Lederman, E. M. Jacobson, J. R. Johnson, A. Tsao, dan T. Turnbull, "Implementation of Strassen\'s algorithm for matrix multiplication," dalam Proc. 1996 ACM/IEEE Conf. Supercomputing, Pittsburgh, PA, USA, 1996, doi: 10.1145/369028.369096.',
    url: 'https://doi.org/10.1145/369028.369096',
  },
  {
    id: 'pearson',
    text: 'K. Pearson, "Note on regression and inheritance in the case of two parents," Proceedings of the Royal Society of London, vol. 58, pp. 240–242, 1895.',
  },
  {
    id: 'johnson',
    text: 'R. A. Johnson dan D. W. Wichern, Applied Multivariate Statistical Analysis, 6th ed. Upper Saddle River, NJ, USA: Pearson Prentice Hall, 2007.',
  },
  {
    id: 'dalpozzolo',
    text: 'A. Dal Pozzolo, O. Caelen, R. A. Johnson, dan G. Bontempi, "Calibrating probability with undersampling for unbalanced classification," dalam Proc. IEEE Symposium Series on Computational Intelligence (SSCI), Cape Town, South Africa, 2015, pp. 159–166, doi: 10.1109/SSCI.2015.33.',
    url: 'https://doi.org/10.1109/SSCI.2015.33',
  },
  {
    id: 'kaggle',
    text: 'Machine Learning Group – ULB, "Credit Card Fraud Detection," Kaggle. [Daring].',
    url: 'https://www.kaggle.com/datasets/mlg-ulb/creditcardfraud',
  },
  {
    id: 'mdn-now',
    text: 'MDN Web Docs, "Performance: now() method." [Daring].',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/Performance/now',
  },
  {
    id: 'mdn-precision',
    text: 'MDN Web Docs, "High precision timing." [Daring].',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/Performance_API/High_precision_timing',
  },
  {
    id: 'mdn-workers',
    text: 'MDN Web Docs, "Web Workers API." [Daring].',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API',
  },
  {
    id: 'mdn-transfer',
    text: 'MDN Web Docs, "Transferable objects." [Daring].',
    url: 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects',
  },
  { id: 'react', text: 'Meta Open Source, "React documentation." [Daring].', url: 'https://react.dev/' },
  { id: 'ts', text: 'Microsoft, "TypeScript documentation." [Daring].', url: 'https://www.typescriptlang.org/docs/' },
  { id: 'recharts', text: 'Recharts, "Recharts: redefined chart library built with React and D3." [Daring].', url: 'https://github.com/recharts/recharts' },
  { id: 'vitest', text: 'Vitest, "Vitest documentation." [Daring].', url: 'https://vitest.dev/' },
  { id: 'papaparse', text: 'Papa Parse, "Papa Parse documentation." [Daring].', url: 'https://www.papaparse.com/docs' },
];
