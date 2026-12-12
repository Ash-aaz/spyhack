import { parseCase, type CustomInput } from './custom'

export const coldWarName = 'Linden Crossing, 1962 (fictional exercise)'

// Use the same import pipeline as a judge's file. The source grades and the
// signal clerk's report are left for the analyst to assess.
const file: CustomInput = {
  question: 'Should we warn travellers that the border at Linden Crossing has closed, or report a railway delay?',
  claims: [
    { name: 'Border closure', terms: ['border closed', 'border closure', 'closed the border'] },
    { name: 'Signal failure', terms: ['signal failure', 'signal failed'] },
  ],
  records: [
    {
      source: 'Linden Evening Post', type: 'article', time: '1962-10-24T16:10:00Z',
      text: 'Border closed at Linden Crossing, a porter tells this paper. The 17.05 passenger train is still at the platform.',
    },
    {
      source: 'Radio Fenwick', type: 'article', time: '1962-10-24T16:18:00Z',
      text: 'The Linden Evening Post reports a border closure. Our correspondent has yet to reach the station.',
    },
    {
      source: 'Meridian News Service', type: 'article', time: '1962-10-24T16:29:00Z',
      text: 'Authorities have closed the border at Linden, according to the Radio Fenwick bulletin.',
    },
    {
      source: 'Linden station signal log', type: 'internal', time: '1962-10-24T16:34:00Z',
      text: 'I held the 17.05 passenger train after the departure signal failed. The station master has called for a fitter.',
    },
    {
      source: 'Linden customs desk', type: 'statement', time: '1962-10-24T16:43:00Z',
      text: 'We have received no border closure order. We cleared six passengers at the road crossing in the last ten minutes.',
    },
  ],
}

export const coldWarCase = () => parseCase(JSON.stringify(file))
