import { skyRoutes, v3 } from './claw-v3.ts'
import { sourceStop, v2 } from './claw-v2.ts'
import { collection } from './claw-costumes.ts'
// Map progression is independent of the old physics and upgrade thresholds.
// Each group owns three stops. A local landmark can change within a group.
export const themeLength = 3
export const regionLength = v2 ? 6 : 3 * themeLength
export const destinations = [
  ['고철 야드', ['구리빛 크레인', 'yard'], ['야광 작업장', 'arcade'], ['달빛 골목', 'lunar']],
  ['밤시장', ['여우 카페', 'lunar'], ['새벽 시장', 'lunar'], ['태엽 무대', 'theatre']],
  ['달빛 숲', ['연못 극장', 'theatre'], ['그림자 극장', 'theatre'], ['모래 숲', 'grove']],
  ['사막', ['오아시스', 'desert'], ['황금 피라미드', 'desert'], ['사막 철도', 'desert']],
  ['번개', ['수력 발전소', 'power'], ['번개 탑', 'power'], ['온천 마을', 'steam']],
  ['화산', ['증기 항구', 'steam'], ['용암 계곡', 'steam'], ['화석 동굴', 'fossil']],
  ['공룡', ['익룡 절벽', 'fossil'], ['티라노 분화구', 'fossil'], ['첫눈 동굴', 'snow']],
  ['첫눈', ['눈꽃 열차', 'snow'], ['북극 기지', 'snow'], ['겨울 숲', 'summit']],
  ['설산', ['설산 산장', 'summit'], ['설인 봉우리', 'summit'], ['유빙 해안', 'glacier']],
  ['빙하', ['얼음 항구', 'glacier'], ['매머드 빙하', 'glacier'], ['얼음 동굴', 'ice']],
  ['빙정', ['서리 정원', 'ice'], ['빙정 성채', 'ice'], ['별나방 숲', 'aurora']],
  ['극광', ['극광 호수', 'aurora'], ['오로라 하늘', 'aurora'], ['바람 고개', 'tundra']],
  ['빙벽', ['검치호 절벽', 'tundra'], ['거인 빙벽', 'tundra'], ['심해 탐사선', 'trench']],
  ['해구', ['검은 해구', 'trench'], ['상어 바다', 'trench'], ['산호 정원', 'reef']],
  ['산호', ['붉은 암초', 'reef'], ['바다별 해안', 'reef'], ['진주 만', 'pearl']],
  ['진주', ['조개 마을', 'pearl'], ['범고래 항로', 'pearl'], ['보물 해안', 'wreck']],
  ['난파선', ['해적 항구', 'wreck'], ['심해 난파선', 'wreck'], ['달빛 해파리', 'jelly']],
  ['해파리', ['꽃빛 수조', 'jelly'], ['독빛 해저', 'jelly'], ['수중 신전', 'abyss']],
  ['달 항로', ['잠긴 도시', 'abyss'], ['해룡의 문', 'abyss'], ['달 기지', 'orbit']],
  ['달기지', ['외계 정거장', 'orbit'], ['은하 항로', 'orbit'], ['우주 정원', 'rocket']],
  ['로켓', ['로켓 발사대', 'rocket'], ['혜성 궤도', 'rocket'], ['운석 지대', 'meteor']],
  ['유성', ['유성우', 'meteor'], ['불사조 혜성', 'meteor'], ['외계 실험실', 'nebula']],
  ['성운', ['삼눈 행성', 'nebula'], ['만타 성운', 'nebula'], ['태양 관측소', 'solar']],
  ['태양', ['홍염 고리', 'solar'], ['태양의 심장', 'solar'], ['그림자 위성', 'void']],
  ['공허', ['심연의 끝', 'void'], ['공허 소용돌이', 'void'], ['별빛 등불', 'lantern']],
  ['노을', ['노을 지붕', 'lantern'], ['천공 마차', 'lantern'], ['버섯 숲', 'grove']],
  ['가시숲', ['정령 호수', 'grove'], ['고목의 심장', 'grove'], ['유령 저택', 'ghost']],
  ['망령', ['악몽 극장', 'ghost'], ['망령 기사단', 'ghost'], ['보석 광산', 'crystal']],
  ['수정', ['수정 미로', 'crystal'], ['수정 성전', 'crystal'], ['불씨 대장간', 'inferno']],
  ['지옥', ['잿빛 강', 'inferno'], ['지옥의 문', 'inferno'], ['모래시계', 'clock']],
  ['시계탑', ['거꾸로 시간', 'clock'], ['영원한 시계탑', 'clock'], ['달빛 바다', 'eclipse']],
  ['월식', ['초승달 정원', 'eclipse'], ['월식 신전', 'eclipse'], ['흑요석 절벽', 'obsidian']],
  ['용의 둥지', ['심판의 눈', 'obsidian'], ['히드라 성채', 'obsidian'], ['암흑룡의 둥지', 'dragon']],
] as const
export function machine(no: number, _district: number) {
  const routeNo = no
  no = sourceStop(no)
  if (v3 && no >= 101) {
    const n = no - 101,
      group = Math.floor(n / 3),
      bay = n % 3
    const [stop, room, base, trimHue, places] = skyRoutes[group]
    const hue = base + bay * 7
    return {
      no: routeNo,
      series: 33 + group,
      room,
      stop,
      bay,
      frame: [2, 4, 8, 0, 5, 9][group],
      form: 24,
      name: places[bay],
      hue,
      sky: 'hsl(' + hue + ',53%,34%)',
      shell: 'hsl(' + (trimHue + bay * 9) + ',85%,59%)',
      trim: 'hsl(' + (hue + 10) + ',85%,80%)',
      variant: n % 4,
    }
  }
  const { form } = collection(no)
  const series = Math.floor((no - 1) / themeLength)
  // Hold the main colours for all three stops, then switch the whole palette.
  const base = collection(series * themeLength + 2)
  const tint = (((no - 1) % themeLength) - 1) * 5
  const hue = (base.hue + tint + 360) % 360
  const accent = (base.accent + tint + 360) % 360
  const [stop, ...places] = destinations[series]
  const [name, room] = places[(no - 1) % themeLength]
  return {
    no: routeNo,
    series,
    room,
    stop,
    bay: no % 3,
    frame:
      room === 'desert'
        ? 6
        : room === 'fossil'
          ? 7
          : room === 'grove' || room === 'lantern'
            ? 8
            : room === 'dragon' || room === 'obsidian'
              ? 9
              : no <= 8
                ? no === 1
                  ? 1
                  : 0
                : no <= 20
                  ? 1
                  : no <= 38
                    ? 2
                    : no <= 56
                      ? 3
                      : no <= 74
                        ? 4
                        : 5,
    form,
    name,
    hue,
    sky: 'hsl(' + hue + ',47%,36%)',
    shell: 'hsl(' + accent + ',78%,56%)',
    trim: 'hsl(' + ((hue + 15) % 360) + ',88%,76%)',
    variant: (no - 1) % 4,
  }
}
export const paints = [
  ['기본 도색', '#ff783f'],
  ['오로라 민트', '#65ffcd'],
  ['태양 금속', '#ffd86a'],
  ['체리 레드', '#fa255b'],
  ['이온 바이올렛', '#ae84ff'],
] as const
export const prizes = [
  { minute: 5, parts: 6 },
  { minute: 10, redraw: 1, paint: 1 },
  { minute: 15, parts: 12, paint: 2 },
] as const
export const dailyLimit = prizes[prizes.length - 1].minute * 60000
export function rewardName(i: number) {
  const r = prizes[i]
  return 'parts' in r ? '부품 ' + r.parts + '개' : '카드 교체권 ' + r.redraw + '장'
}
export const shop = [
  { id: 0, name: '체리 레드 도색', price: '1,100원', paint: 3 },
  { id: 4, name: '이온 바이올렛 도색', price: '1,900원', paint: 4 },
  { id: 3, name: '광고 제거', price: '3,300원', paint: 0 },
]
