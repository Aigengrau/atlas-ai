export function Spark({ size = 25 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="currentColor">
      <path d="M13 3Q14.8 14 26 16Q14.8 18 13 29Q11 18 0 16Q11 14 13 3" />
      <path d="M25 0Q25.8 5.2 31 6Q25.8 6.8 25 12Q24.2 6.8 19 6Q24.2 5.2 25 0M26 22Q26.6 25.4 30 26Q26.6 26.6 26 30Q25.4 26.6 22 26Q25.4 25.4 26 22" />
    </svg>
  )
}
const designs: Record<string, [string, string, string]> = {
  'PK-24': [
    '#eff1ed',
    '#606951',
    'M15 10V6H25V10 M10 18Q10 9 17 9H23Q30 9 30 18V33H10Z M14 23H26V32H14Z M15 14H25 M8 24H10V31H8 M30 24H32V31H30',
  ],
  'JK-02': [
    '#faf0e8',
    '#d67a3d',
    'M14 10L17 6H23L26 10L31 13L36 29L30 31L27 21L28 34H12L13 21L10 31L4 29L9 13Z M14 10L20 15L26 10 M20 15V33 M14 27L17 24 M26 27L23 24',
  ],
  'BT-08': [
    '#f0ece8',
    '#997255',
    'M9 9H20L21 17L27 23L34 25Q37 26 35 32H6L7 23Z M6 29H35 M12 11L13 20L8 25 M18 14H22 M19 18L23 17 M21 21L25 19 M24 24L28 21',
  ],
  'TN-03': [
    '#e8eef2',
    '#6682a0',
    'M3 31L15 9L25 10L37 31Z M15 9L27 31 M9 31L15 18L21 31 M15 18V31 M3 31L3 28 M37 31V28',
  ],
  'FL-12': [
    '#e6f1f0',
    '#548783',
    'M16 10V6H24V10 M16 10Q12 12 13 16V31Q13 34 16 34H24Q27 34 27 31V16Q28 12 24 10Z M14 16H26 M16 10H24 M17 18V27 M23 6L29 7V12L26 14',
  ],
  'LP-05': [
    '#fff2dc',
    '#d99a34',
    'M13 14V10A7 7 0 0 1 27 10V14 M12 14L16 10H24L28 14Z M13 14H27V29H13Z M12 29H28L30 34H10Z M17 15V29 M23 15V29',
  ],
  'BG-01': [
    '#eeeef5',
    '#6c6c8e',
    'M15 16V11Q20 4 25 11V16 M6 17Q7 14 11 14H29Q34 14 35 20V30H5V20Z M13 14V30 M27 14V30 M10 19H30 M16 14V30 M24 14V30',
  ],
  'CP-04': [
    '#f1e9e7',
    '#a35f51',
    'M7 25Q7 10 20 10Q31 10 31 23L37 27Q32 30 20 26L7 26Z M20 10Q25 13 24 23 M17 10Q11 16 13 25 M20 25L31 23',
  ],
}
export function ItemIcon({ sku }: { sku: string }) {
  const [back, fill, d] = designs[sku]
  return (
    <svg aria-hidden="true" className="item-icon" viewBox="0 0 40 40" style={{ background: back }}>
      <path
        d={d}
        fill={fill}
        stroke="#162538"
        strokeOpacity=".8"
        strokeWidth="1.35"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  )
}
