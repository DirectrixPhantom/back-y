/**
 * Comic page layouts traced from Yacermino's own pages (C:\MCI\3-Artists+Friends\Yacermino). Each panel is
 * [x, y, width, height] as parts of the page, so a layout fits any page size.
 */
export interface ComicPage {
  id: string
  name: string
  panels: readonly (readonly [number, number, number, number])[]
}

export const COMIC_PAGES: readonly ComicPage[] = [
  {
    id: 'page-10',
    name: 'Page 10',
    panels: [[0.06, 0.03, 0.88, 0.12], [0.06, 0.165, 0.88, 0.2], [0.06, 0.38, 0.88, 0.23], [0.06, 0.625, 0.17, 0.345], [0.245, 0.625, 0.17, 0.345], [0.43, 0.625, 0.51, 0.345]],
  },
  {
    id: 'page-13',
    name: 'Page 13',
    panels: [
      [0.05, 0.03, 0.38, 0.28], [0.445, 0.03, 0.505, 0.28],
      [0.05, 0.325, 0.27, 0.3], [0.335, 0.325, 0.3, 0.3], [0.65, 0.325, 0.3, 0.3],
      [0.05, 0.64, 0.33, 0.33], [0.395, 0.64, 0.29, 0.33], [0.7, 0.64, 0.25, 0.33],
    ],
  },
  {
    id: 'olga-vs-silver',
    name: 'Olga Vs Silver',
    panels: [[0.05, 0.03, 0.9, 0.34], [0.05, 0.385, 0.46, 0.585], [0.525, 0.385, 0.425, 0.185], [0.525, 0.585, 0.425, 0.185], [0.525, 0.785, 0.425, 0.185]],
  },
  {
    id: 'kirate-vs-kyria',
    name: 'Kirate Vs Kyria',
    panels: [[0.05, 0.03, 0.9, 0.14], [0.05, 0.185, 0.9, 0.42], [0.05, 0.62, 0.28, 0.35], [0.345, 0.62, 0.605, 0.35]],
  },
]
