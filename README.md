# 민호에게 — 인터랙티브 그림책

고양이로 그린 **민호**와 개로 그린 **나**의 하루를 각자 넘겨 읽다가, 두 이야기가 하나로 만나고, 마지막에 편지를 받는 그림책입니다.
어떤 순서로 읽든 결국 같은 만남에 도착합니다.

```
Phase 1  민호의 하루 │ 나의 하루      화면을 둘로 나눠 각자 넘김 (PC 좌우 · 모바일 위아래)
Phase 2  두 이야기의 합류            두 이야기를 다 읽은 순간 자동으로 하나의 화면이 됨
Phase 3~4 함께하는 일상 · 산책 에피소드  Single / Comic 모드
Phase 5  편지를 쓰는 개              고개 숙이기 · 연필 움직임 · 글씨 · 접기 · 봉투
Phase 6  편지 개봉                   봉투가 가운데로 → 덮개 → 편지지 → 펼침 → 읽기
```

- **Vite + React + TypeScript + Framer Motion**, 서버·DB 없는 정적 사이트
- 이야기·그림·연출은 모두 `public/story.json` 한 파일에서 관리합니다. **코드 수정 없이** 바꿀 수 있습니다.
- 지금 들어 있는 그림과 소리는 모두 **임시 자료**입니다 (`public/assets/placeholder`, `public/assets/sound`).

---

## 0. 연출 흐름 요약

| 구간 | 연출 |
|---|---|
| 분할 화면 | 각자 넘김. **마지막 컷에서 한 번 더 눌러야** 그쪽이 '다 읽음'. 먼저 끝난 쪽은 이름·진행 표시가 사라지고 "기다리는 중…"(`waitText`)이 잠깐 보인 뒤 화면이 옅어져 상대 쪽으로 시선이 넘어감 |
| 합류 | 두 장면이 잠시 머무름 → 이름·진행 표시 사라짐 → 가운데 선이 가운데부터 지워짐 → 두 장면이 가운데 쪽으로 다가가며 옅어짐 → 함께 있는 그림(모징 → 🩶). 입력 잠금 |
| 산책 대사 | "산책가까?" → 고양이 얼굴로 짧은 컷 전환, "난 고양인데?" → 탭 → "그리구 방금 다녀왔잖아 자기야.." |
| 편지 쓰기 | 의젓하게 앉은 모습 → 앞발과 연필만 세 번 작게 움직임("슥슥") → 멈춘 뒤 봉투 등장. 이 장면은 **봉투를 직접 눌러야** 넘어감(다른 곳을 누르면 봉투가 살짝 흔들림) |
| 편지 | 읽는 동안 화면을 눌러도 넘어가지 않음. 끝까지 내리면 "편지 접기" 버튼이 나타나고, 그 버튼으로만 다음으로 |
| 엔딩 | 산책줄 든 고양이 → 함께 누운 그림(눈 뜸) → 천천히 눈을 감음 → 둘 사이에 작은 손그림 하트 하나 → 그대로 머무름, 잠시 뒤 "처음부터 다시 읽기" |

- 큰 하트가 떠오르는 아웃트로는 `"ending": { "outro": { … } }` 로 다시 켤 수 있습니다 (현재 `"outro": false`).
- 엔딩의 눈 감기: `ending-2-eyes.png`(눈 뜬 부분만 잘라 낸 투명 PNG)를 덮어 두었다가 `exit: "slowFade"` 로 천천히 지웁니다. 장면은 `advance: { "type": "auto", "delay": 2600 }` 로 단계가 저절로 넘어갑니다.
- 편지 쓰기의 앞발: `writing-paw.png`(앞발·연필 부분, 가장자리를 부드럽게 처리)를 `scribble` 애니메이션(`angle`, `origin`=손목, `burst`=한 번에 끄적이는 횟수, `repeat`=추가 반복 횟수, `repeatDelay`=쉬는 시간)으로 움직입니다. 현재: 1.5초 쓰고 → 1초 멈춤 → 다시 1.5초 쓰고 → 봉투(6.1초).

### 캐릭터의 작은 움직임
평소에는 깜빡임과 숨쉬기만 있고, 귀·꼬리·고개는 특정 대사에서만 반응합니다.

| 장면 | 움직임 | 조각 그림 |
| --- | --- | --- |
| cat-01 · 06 · 08 · 09, dog-01 · 03 · 07, 합류 그림, together 2~4, 편지 쓰기 | 3~4.5초마다 천천히 깜빡임 (일부는 두 번 연달아) | `<그림>-blink.png` (눈 감은 부분만 있는 투명 PNG) |
| dog-05 "놀아!" | 꼬리 살랑 | `dog-05-base.png`(꼬리 지운 바탕) + `dog-05-tail.png` |
| dog-06 "산책갈랭?" | 꼬리 살랑 + 고개 갸웃 두 번 | `dog-06-base.png` + `dog-06-tail.png` · `dog-06-head.png` |
| 고양이 얼굴 "그리구 방금 다녀왔잖아" (2단계) | 귀 한 번 톡 + 눈을 가늘게 | `together-4-base.png` + `together-4-ear.png`, `together-4-squint.png` |
| cat-02, dog-08, 엔딩 두 장 | 숨쉬기 (아래 기준 0.5~0.65%, 5~5.6초) | 장면의 `"animation": {"type":"breathe"}` |
| dog-06, together-3 | 반가워서 살짝 들썩 (`eager`) | 바탕과 조각에 같은 값을 걸어 함께 움직임 |
| 고양이 얼굴 1단계 | 고개를 아주 살짝 갸웃 (`react`) | 〃 |

바탕 그림에 움직임(`eager`, `react` 등)을 건 장면은 그 위 조각 레이어에도 같은 움직임을 함께 적어야 조각이 떨어지지 않습니다.
조각 그림은 모두 원본과 같은 크기의 투명 PNG라 `x:0, y:0, width:100` 으로 겹치면 제자리에 맞습니다. 바탕(`-base`)은 조각 자리를 흰색으로 지운 그림이고, 조각 가장자리는 살짝 번지게 해 두어 회전해도 이음새가 거의 보이지 않습니다.
반응을 특정 단계에 거는 방법: 같은 조각을 두 레이어로 두고, 하나는 `hideAt: 1, exit: "none"`, 다른 하나는 `step: 1` + 움직임(예 `twitch`)으로 바꿔 끼웁니다.

## 1. 실행하기

```bash
npm install
```

```bash
npm run dev
```

`http://localhost:5173` 을 엽니다. 같은 와이파이의 휴대폰에서는 터미널에 나오는 `Network` 주소로 접속합니다.

```bash
npm run build
```

타입 검사 후 `dist/` 에 결과물을 만듭니다. `npm run preview` 로 확인할 수 있습니다.

**작업 중 특정 장면 바로 보기**: 주소 끝에 `#장면ID` 를 붙이면 분할 화면을 건너뛰고 그 장면부터 시작합니다.
예: `http://localhost:5173/#writing`, `#letter`, `#walk-2`. `#` 없이 열면 처음(분할 화면)부터 시작합니다.

---

## 2. 폴더 구조

```
public/
  story.json              ← 이야기 전체
  assets/placeholder/     ← 임시 그림 (실제 그림으로 교체)
  assets/sound/           ← 임시 효과음·배경음
  _headers                ← Cloudflare Pages 캐시 설정
src/
  types.ts                ← story.json 이 정리된 뒤의 타입
  lib/story.ts            ← story.json 읽기·기본값 채우기
  lib/layout.ts           ← 원본 비율 유지 배치, 컷툰 배치 계산
  lib/anim.ts             ← 모든 애니메이션 정의
  hooks/usePlayer.ts      ← 그림책 플레이어 하나의 진행 상태
  components/Book.tsx     ← 전체 단계(분할 → 합류 이후) 관리
  components/Split.tsx    ← Phase 1 두 영역
  components/LetterScene.tsx ← 편지 개봉
scripts/                  ← 임시 그림·소리 생성 스크립트
```

### 진행 상태는 셋으로 나뉘어 있습니다

| 상태 | 담당 | 내용 |
| --- | --- | --- |
| 고양이 진행 | `catPlayer` | 몇 번째 컷, 컷 안의 몇 번째 단계, 완료 여부 |
| 개 진행 | `dogPlayer` | 같은 구조, 완전히 독립 |
| 전체 단계 | `Book` 의 `phase` | `split`(Phase 1) / `main`(Phase 2~6) |

두 플레이어가 모두 `done` 이 되는 순간 `phase` 가 `main` 으로 바뀌고 합류 연출이 시작됩니다.

---

## 3. 실제 삽화로 교체하기

1. 그림을 `public/assets/` 아래에 넣습니다. 예: `public/assets/art/cat-01.png`
2. `public/story.json` 에서 경로를 바꿉니다. 경로는 `public/` 기준이며 앞에 `/` 를 붙이지 않습니다.
3. 새로고침하면 반영됩니다.

| 항목 | 권장 |
| --- | --- |
| 형식 | 바탕 그림은 PNG/JPG/WebP, 위에 얹는 요소(인물, 하트, 앞발 등)는 **투명 배경 PNG/WebP** |
| 해상도 | 가로 **1200~1600px** 이상 (휴대폰 고해상도 화면 대응) |
| 용량 | 한 장 500KB 이하 권장. 연필 그림은 흑백 PNG 나 품질 80 정도 WebP 가 가볍습니다 |
| 비율 | 자유입니다. 그림은 **원본 비율 그대로**, 잘리지 않고 화면 안에 맞춰집니다 |
| 배경색 | 흰 바탕(`#ffffff`)과 어울리도록, 스캔한 그림은 배경을 순백으로 보정하거나 투명하게 |
| 레이어 그림 | 같은 장면에 겹치는 레이어(합류 장면의 고양이·개, 편지 쓰는 장면의 머리·앞발·편지지)는 **바탕 그림과 같은 캔버스 크기**로 그리면 위치 지정 없이 그대로 겹쳐집니다 |
| 편지봉투 | `back`·`front`·`flap` 세 장을 **같은 캔버스 크기**로 (7장 참고) |

---

## 4. story.json 전체 구조

```json
{
  "meta": { … },
  "sound": { … },
  "catStory":     { "title": "민호의 하루", "scenes": [ … ] },
  "dogStory":     { "title": "나의 하루",   "scenes": [ … ] },
  "mergeScene":   { … },
  "sharedStory":  { "scenes": [ … ] },
  "writingScene": { … },
  "letterScene":  { … }
}
```

### 4-1. meta

| 키 | 기본값 | 설명 |
| --- | --- | --- |
| `title` | | 브라우저 탭 제목 |
| `background` | `#ffffff` | 기본 배경색 (단색 흰색) |
| `transition` | `{ "type": "fade", "duration": 700 }` | 장면에 전환을 따로 적지 않았을 때의 기본 전환 |
| `preloadAhead` | `3` | 미리 불러둘 다음 장면 수 |
| `padding` | `20` | 합류 이후 화면의 여백(px) |
| `splitPadding` | `14` | 분할 화면 각 영역의 여백(px) |
| `maxFrameWidth` | `1100` | PC 에서 그림의 최대 너비(px) |
| `startHint` | `눌러서 넘겨보세요` | 각 영역의 첫 장면에만 잠시 나타나는 안내 |
| `restartLabel` | `처음부터 다시 읽기` | 편지를 다 읽은 뒤 나타나는 문구 |

---

## 5. Phase 1 — catStory / dogStory

```json
"catStory": {
  "title": "민호의 하루",
  "doneText": "민호의 하루 끝 · 다른 쪽 이야기도 넘겨보세요",
  "background": "#ffffff",
  "scenes": [
    { "image": "assets/art/cat-01.png", "note": "민호" },
    { "image": "assets/art/cat-02.png", "note": "푸데푸데", "transition": "slide" },
    { "image": "assets/art/cat-03.png", "line": "음.." }
  ]
}
```

- `scenes` 에는 **이미지 경로만** 적어도 되고, 연출이 필요한 컷만 객체로 적으면 됩니다 (장면 항목은 8장 참고).
- 그림과 글은 따로 저장됩니다. 그림은 `public/assets/art/` 의 PNG, 글은 `story.json` 의 텍스트입니다. 글만 고칠 때는 그림을 건드릴 필요가 없습니다.
- `"line"` = 대사(손글씨체, 크게), `"note"` = 상황설명(작은 명조, 흐리게). 괄호는 적지 않습니다. 줄바꿈은 `\n`.
- 서체는 `src/styles.css` 맨 위 `--font-line`, `--font-note` 두 줄에서 바꿉니다. 크기·색은 같은 파일의 `.caption-line`, `.caption-note`.
- 고양이와 개의 **컷 수가 달라도** 됩니다 (현재 12컷 / 8컷).
- 한 영역을 누르면 그쪽만 넘어가고, 가로로 밀면 그쪽만 앞뒤로 이동합니다.
- 다 읽은 영역은 마지막 컷에 머물고, 더 눌러도 처음으로 돌아가거나 다음 단계로 넘어가지 않습니다. 다른 쪽이 아직이면 `doneText` 가 흐릿하게 나타납니다.
- 두 이야기를 모두 다 읽은 순간 Phase 2 가 시작됩니다.

| 화면 | 분할 |
| --- | --- |
| 가로가 더 긴 화면 (PC, 가로로 든 휴대폰) | 좌: 민호 / 우: 나 |
| 세로 화면 (휴대폰) | 위: 민호 / 아래: 나 |

---

## 6. Phase 2 — mergeScene (합류)

> 현재는 `cat` / `dog` / `hearts` 없이 `image`(together-1) 한 장만 씁니다. 두 화면이 사라진 뒤 그 그림이 나타나고, 글 `모징` → 탭 → `🩶` 순서입니다. 아래 항목은 고양이·개가 양쪽에서 다가오는 연출을 쓸 때의 설정입니다.

```json
"mergeScene": {
  "id": "meet",
  "image": "assets/art/meet-bg.png",
  "hold": 1000,
  "dividerFade": 800,
  "fadeOut": 1100,
  "meetDuration": 1400,
  "cat": { "src": "assets/art/meet-cat.png", "x": 0, "y": 0, "width": 100, "distance": 30 },
  "dog": { "src": "assets/art/meet-dog.png", "x": 0, "y": 0, "width": 100, "distance": 30 },
  "hearts": {
    "src": "assets/art/heart.png",
    "interval": 380,
    "items": [ { "x": 47, "y": 38, "width": 6 }, { "x": 41, "y": 32, "width": 4.5 } ]
  },
  "text": "그리고 저녁, 우리는 같은 방에서 만났다."
}
```

연출 순서와 시간(ms):

| 순서 | 내용 | 설정 |
| --- | --- | --- |
| ① | 두 영역의 마지막 컷을 잠시 유지 | `hold` |
| ② | 가운데 분할선이 서서히 사라짐 | `dividerFade` |
| ③④ | 양쪽 그림이 사라지며 통합 배경(`image`)이 나타남 | `fadeOut` |
| ⑤ | 고양이와 개가 원래 있던 쪽에서 들어와 만남 (PC: 좌·우, 모바일: 위·아래) | `meetDuration`, `distance`(자기 크기의 %) |
| ⑥ | 하트가 차례로 나타나 살짝 떠다님 | `hearts.interval` |
| | 글이 나타남 | `text` |

- 연출이 모두 끝날 때까지 **입력이 잠깁니다**. 연타해도 다음 장면으로 넘어가지 않습니다. 잠금 시간은 자동 계산되며, `"lock": 6000` 처럼 직접 정할 수도 있습니다.
- 고양이·개 그림을 배경과 같은 캔버스 크기의 투명 PNG 로 그리면 `x:0, y:0, width:100` 으로 그대로 겹쳐집니다.
- 하트 위치는 프레임 대비 % 입니다.

---

## 7. Phase 3~4 — sharedStory (Single / Comic 모드)

```json
"sharedStory": {
  "scenes": [
    {
      "id": "together",
      "mode": "comic",
      "layout": { "columns": 2, "gap": 2.5 },
      "cuts": [
        { "src": "assets/art/a1.png", "animation": "fade" },
        { "src": "assets/art/a2.png", "animation": "sequential" },
        { "src": "assets/art/a3.png" },
        { "src": "assets/art/a4.png", "sound": "assets/sound/pop.mp3" }
      ],
      "text": "함께라서 좋은 날들."
    },
    {
      "id": "walk",
      "mode": "single",
      "cutTransition": { "type": "fade", "duration": 450 },
      "cuts": [
        { "image": "assets/art/walk-1.png", "text": "나는 산책이 가고 싶다." },
        { "image": "assets/art/walk-2.png", "text": "민호는 조금 난처하다." }
      ]
    }
  ]
}
```

| 모드 | 동작 |
| --- | --- |
| `single` | 누를 때마다 그림이 **다음 그림으로 교체**됩니다. 컷마다 `text` 를 달 수 있습니다. 컷 사이 전환은 `cutTransition` |
| `comic` | 누를 때마다 **새 컷이 추가**되어 한 장의 만화 페이지가 완성됩니다. 다 채워진 뒤 누르면 다음 장면으로 |
| (생략) | 일반 그림 장면 (8장) |

**Comic 배치 (`layout`)** — 컷의 원본 비율을 유지한 채 줄마다 높이를 맞춰 가로를 채우고, 줄을 세로로 쌓습니다.

| 키 | 예 | 결과 |
| --- | --- | --- |
| `columns` | `2` | 한 줄에 2컷씩 (2×2 등) |
| `rows` | `[1, 2]` | 첫 줄 1컷(넓게), 둘째 줄 2컷 |
| `direction` | `"row"` | 모든 컷을 한 줄에 |
| (생략) | | 한 줄에 1컷씩 세로로 |
| `gap` | `2.5` | 컷 사이 간격 (프레임 너비의 %) |

---

## 8. 장면 항목 (모든 장면 공통)

| 키 | 설명 |
| --- | --- |
| `id` | 장면 ID (주소 `#id` 로도 쓰임) |
| `image` | 바탕 그림. **이 그림의 비율이 장면의 비율**이 됩니다 |
| `aspect` | 바탕 그림 없이 레이어만 쓸 때 비율. 예: `"3:4"` |
| `animation` | 바탕 그림 애니메이션 (9장) |
| `transition` | 이 장면으로 **들어올 때**의 전환. 뒤로 가면 반대로 재생 |
| `background` | 장면 배경색 |
| `layers` | 바탕 위에 얹는 이미지·글·프레임 애니메이션 레이어 |
| `text` | 글 (아래 참고) |
| `sound` | 장면에 들어올 때 한 번 재생 |
| `advance` | 다음으로 넘어가는 조건 (아래 참고) |
| `lock` | 장면에 들어온 뒤 입력을 잠그는 시간(ms) |

### 한 장면 = 한 컷이 아닙니다 (단계 step)

누를 때마다 **장면 안의 다음 단계**가 먼저 진행되고, 마지막 단계까지 본 뒤 다음 장면으로 넘어갑니다.

- 레이어·글에 `"step": 1` 이면 첫 번째 터치에 나타납니다. 없으면 `0` (처음부터 보임).
- `"hideAt": 2` 이면 두 번째 터치에 사라집니다. 사라지는 방식은 `"exit"`: `fade`(기본) · `fold`(종이 접히듯) · `none`.
- 뒤로 가면 단계가 거꾸로 돌아갑니다.

### layers

```json
{ "id": "cat", "src": "assets/art/cat.png", "x": 50, "y": 45, "width": 30, "step": 0, "z": 2, "animation": "fade" }
```

| 키 | 설명 |
| --- | --- |
| `x`, `y` | 레이어 왼쪽 위 모서리 위치 (프레임 너비/높이의 %) |
| `width` | 프레임 너비 대비 % (높이는 이미지 비율대로) |
| `z` | 겹침 순서 |
| `step`, `hideAt`, `exit`, `exitOrigin` | 등장·퇴장 단계와 방식. `exitOrigin` 은 접히는 기준점 (`"51% 66%"`) |
| `sound` | 나타날 때 재생할 효과음 |
| `text` | `src` 대신 글을 넣으면 글 레이어. `size`(프레임 너비 대비 %), `font`(`serif`·`hand`), `align`, `color` |
| `frames`, `fps`, `loop` | **연속 이미지 프레임 애니메이션**. `"frames": ["paw-1.png", "paw-2.png", "paw-3.png"], "fps": 5` |
| `envelope: true` | 편지봉투(letterScene 의 봉투 그림 세 장)를 이 자리에 그립니다 |
| `tap` | 눌렀을 때 반응. `{ "effect": "wiggle", "swap": "깬 고양이.png", "sound": "…" }` |

### text

```json
"text": [
  { "content": "그날 밤, 나는 편지를 쓰기로 했다.", "slot": "a", "hideAt": 1 },
  { "content": "곱게 접어서", "slot": "a", "step": 1, "hideAt": 2 },
  { "content": "봉투에 담았다.", "slot": "a", "step": 2 }
]
```

| 키 | 설명 |
| --- | --- |
| `style` | `caption`(기본) · `title` · `small` · `hint` |
| `position` | `below`(그림 아래, 기본) · `above` · `over`(그림 속, `x`/`y`/`width`/`size`) |
| `slot` | 같은 `slot` 의 글은 같은 자리에서 서로 바뀌어 나타납니다 |
| `font` | `serif`(기본, 고운바탕) · `hand`(나눔손글씨 펜) |

### advance (다음 진행 조건)

| 값 | 동작 |
| --- | --- |
| `"tap"` (기본) | 터치·스와이프·키보드로 다음 |
| `{ "type": "auto", "delay": 3000 }` | 단계마다 지정 시간 뒤 자동으로 다음 (독자가 속도를 정하는 책이므로 꼭 필요한 곳에만) |
| `{ "type": "hotspot", "target": "레이어id", "hint": "…", "autoNext": 1200 }` | 지정한 그림을 눌러야 다음으로 (다른 곳을 누르면 대상이 살짝 흔들리며 `hint` 표시) |
| `"none"` | 넘어가지 않음 |

---

## 8-1. 그림 크기와 글 위치

```json
{ "image": "assets/art/cat-09.png", "shot": "close", "line": { "text": "회사 주거", "x": 33, "y": 1, "width": 34 } }
```

- `"shot": "full"` 전신 그림: 화면의 약 74% 크기로 여백을 두고 놓입니다 (`meta.fullShotFill`).
- `"shot": "close"` 클로즈업: 여백을 줄여 화면을 꽉 채웁니다 (`meta.closeShotPadding`).
- 직접 정하려면 `"fill": 0.6` 처럼 0~1 값을 적습니다.
- 글에 `x`, `y`, `width` 를 적으면 그림 위 그 자리에 놓입니다. 단위는 그림 너비·높이 기준 %이고, 음수를 쓰면 그림 바깥(위·왼쪽)에 놓입니다. `align` 은 `left` / `center` / `right`.
- 대사·상황설명은 바탕색 테두리가 살짝 번지게 그려져, 그림 선 위에 겹쳐도 읽힙니다.
- 줄을 직접 나누려면 글 안에 `\n` 을 넣습니다.

### 프레임 애니메이션 (냥냥펀치)

```json
{ "id": "cat-punch", "image": "assets/art/cat-10a.png", "shot": "full",
  "layers": [{ "id": "punch", "frames": ["…10a.png", "…10a.png", "…10b.png", "…10a.png", "…10b.png", "…10a.png"], "fps": 7, "x": 0, "y": 0, "width": 100 }] }
```

같은 크기의 그림 여러 장을 `frames` 순서대로 번갈아 보여줍니다. 같은 그림을 여러 번 적어 박자를 만들 수 있습니다 (위 예: 잠깐 멈췄다가 두 번 펀치).

## 9. 애니메이션 설정

`animation` 은 문자열, 객체, 또는 배열입니다. 배열이면 "등장 효과 1개 + 계속되는 움직임 여러 개"가 함께 적용됩니다. 시간 단위는 모두 **ms** 입니다.

```json
"animation": [ { "type": "fade", "delay": 300 }, { "type": "floating", "amplitude": 0.5 } ]
```

**장면 전환 (`transition`)**

| type | 효과 |
| --- | --- |
| `fade` | 서서히 겹쳐지며 (기본) |
| `pageTurn` | 왼쪽을 축으로 종이를 넘기듯. 뒤로 가면 되돌아옴 |
| `slide` | 다음 그림이 옆에서 |
| `zoom` | 살짝 확대된 상태에서 가라앉으며 |
| `none` | 즉시 |

**등장 효과**

| type | 효과 | 옵션 (기본값) |
| --- | --- | --- |
| `fade` | 서서히 나타남 | `duration` 800, `delay` 0 |
| `slide` | 옆에서 미끄러지며 | `from`: `left`·`right`·`top`·`bottom`, `distance` 14 |
| `sequential` | 살짝 떠오르며 (순차 등장용) | `distance` 10, `duration` 700 |
| `zoomIn` | 조금 커지며 (말풍선·봉투 등) | `from` 0.94, `duration` 700 |
| `wipe` | 한쪽부터 드러남 | `from`, `duration` 1400 |
| `write` | **글씨가 써지듯**. 그림 레이어는 왼쪽부터 일정한 속도로 드러나고, 글 레이어는 한 글자씩 나타남 | `duration` 2800, `delay` |
| `none` | 즉시 | |

**계속되는 움직임**

| type | 효과 | 옵션 (기본값) |
| --- | --- | --- |
| `floating` | 위아래로 미세하게 떠다님 | `amplitude` 0.6(프레임 너비 %), `rotate` 0.6(도), `duration` 4200 |
| `sway` | 좌우로 살짝 흔들림 | `angle` 1.5, `origin` "50% 100%" |
| `nod` | **고개를 숙였다가 듦** | `angle` 7(도), `origin`(목 위치, 예 "51.6% 41%"), `duration` 2600, `repeatDelay` 1400 |
| `scribble` | **연필·앞발의 작은 움직임** | `amplitude` 0.5 또는 `angle`+`origin`, `burst` 1, `duration` 900, `repeat`, `repeatDelay` |
| `zoom` | 장면을 천천히 확대 | `from` 1, `to` 1.12, `origin`, `duration` 9000 |
| `blink` | **눈 깜빡임** — 눈 감은 조각을 잠깐 보였다 숨김 | `duration` 240, `repeatDelay` 4200, `delay`, `double`(두 번 연달아) |
| `twitch` | **귀를 한 번 톡** | `angle` 8, `origin`(귀 뿌리), `duration` 520, `repeat` 0 |
| `wag` | **꼬리 살랑** — 몇 번 흔들고 잠깐 쉼 | `angle` 9, `burst` 3, `origin`(꼬리 뿌리), `repeatDelay` 900 |
| `tilt` | **고개 갸웃** 했다가 돌아옴 | `angle` 4, `origin`(목), `duration` 2600, `repeat` 0 |
| `breathe` | **숨쉬기** — 아래쪽 기준으로 살짝 부풀었다 가라앉음 | `amplitude` 0.65(%, 최대 1.2), `duration` 5200, `repeatDelay` 600, `origin` "50% 95%" |
| `eager` | 위로 두 번 들썩 | `amplitude` 0.7, `duration` 1200, `repeat` 0 |
| `react` | 고개를 살짝 갸웃 | `angle` 1.1, `origin` "50% 85%", `duration` 1300, `repeat` 0 |

기기에서 "동작 줄이기"를 켠 독자에게는 모든 움직임이 짧은 페이드로 바뀝니다.

---

## 10. Phase 5 — writingScene (편지를 쓰는 개)

임시 자료의 구성 (모든 레이어가 바탕과 같은 1200×1200 캔버스):

| 레이어 | 단계 | 연출 |
| --- | --- | --- |
| `dog-body` | 0 | 그대로 |
| `dog-head` | 0 | `nod` — 목을 축으로 천천히 고개를 숙임 |
| `paper` | 0 → 1에서 사라짐 | `exit: "fold"` — 접히며 사라짐 |
| `words` | 0 → 1에서 사라짐 | `write` — 편지지에 글씨가 써짐 |
| `paw` | 0 → 2에서 사라짐 | `frames` 3장 + `scribble` — 연필을 쥔 앞발 |
| `folded` | 1 → 2에서 사라짐 | 접힌 편지 |
| `envelope` | 2 | `envelope: true` + `zoomIn` — 완성된 봉투 |

글(`text`)은 `slot` 을 같게 두어 단계마다 한 줄씩 바뀝니다.

---

## 11. Phase 6 — letterScene (편지 개봉)

```json
"letterScene": {
  "intro": { "layer": "envelope", "duration": 1500 },
  "hint": "봉투를 눌러 열어보세요",
  "envelope": {
    "back":  "assets/art/envelope-back.png",
    "flap":  "assets/art/envelope-flap.png",
    "front": "assets/art/envelope-front.png"
  },
  "letter": {
    "image": null,
    "font": "hand",
    "greeting": "민호에게,",
    "body": ["첫 문단", "둘째 문단\n줄바꿈"],
    "closing": "언제나 네 옆에서,",
    "signature": "나",
    "date": "겨울밤"
  }
}
```

연출: 편지 쓰는 장면의 봉투(`intro.layer`)가 **그 자리에서 화면 가운데로 이동**하고 주변 그림은 서서히 사라짐 → 봉투를 누르면 덮개가 열림 → 편지지가 봉투 위로 올라옴 → 가운데에서 펼쳐짐 → 읽기.
읽는 중에는 편지지 안을 위아래로 스크롤할 수 있고, 다 읽으면 "처음부터 다시 읽기"가 흐릿하게 나타납니다.

**봉투 그림 세 장** (모두 같은 캔버스 크기, 투명 배경):

| 파일 | 내용 |
| --- | --- |
| `back` | 봉투 뒷면(안쪽) 전체 |
| `front` | 앞쪽 주머니 (아래 V 자 부분만) |
| `flap` | 닫힌 상태의 덮개 (위쪽 역삼각형만). 위 가장자리를 축으로 뒤집히며 열립니다 |

**편지 내용**: 손편지를 스캔했다면 `"image": "assets/art/letter.png"` (텍스트보다 우선, 길면 스크롤). 텍스트라면 `font`(`hand`·`serif`), `fontSize`, `paper`(편지지 색), `lined`(줄 무늬), `maxWidth` 를 조절합니다. 예시 이미지: `assets/placeholder/letter-handwritten.svg`.

---

## 11-1. ending — 편지 다음 엔딩과 하트 아웃트로

```json
"ending": {
  "scenes": [
    { "id": "ending-1", "image": "assets/art/ending-1.png", "shot": "full" },
    { "id": "ending-2", "image": "assets/art/ending-2.png", "shot": "full" }
  ],
  "outro": { "hearts": 16, "message": null, "bigHeartDelay": 1800 }
}
```

- `ending` 이 있으면 편지를 다 읽은 뒤 편지 바깥을 누르거나 오른쪽 아래 `›` 를 누르면 엔딩으로 넘어갑니다. 편지지 위를 누르는 것은 무시됩니다(스크롤용).
- 아웃트로: 손그림 하트들이 아래에서 떠오르고, 가운데 큰 하트가 한 획으로 그려진 뒤 회색으로 채워지며 "처음부터 다시 읽기" 가 나타납니다.
- `hearts` 떠오르는 하트 수, `message` 큰 하트 아래 글(없으면 `null`), `bigHeartDelay` 큰 하트가 그려지기 시작하는 시각(ms).

## 12. 사운드

```json
"sound": {
  "bgm":          { "src": "assets/sound/bgm.mp3", "volume": 0.22 },
  "pageTurn":     { "src": "assets/sound/page-turn.mp3", "volume": 0.45 },
  "envelopeOpen": { "src": "assets/sound/envelope-open.mp3" },
  "letterSlide":  { "src": "assets/sound/letter-slide.mp3" },
  "merge":        { "src": "assets/sound/merge.mp3" },
  "startMuted": false
}
```

- 소리는 **첫 터치 이후에만** 재생됩니다. 배경음악은 서서히 커집니다.
- 오른쪽 위 스피커 아이콘(또는 `M` 키)으로 음소거. 선택은 기기에 기억됩니다.
- 장면별: 장면 `sound`, 레이어/컷 `sound`(나타날 때), `tap.sound`.
- 형식은 **MP3 또는 AAC(m4a)** 권장. 지금의 WAV 는 임시입니다. 아이폰 무음 스위치가 켜져 있으면 소리가 나지 않습니다.

---

## 13. 조작

| | 모바일 | PC |
| --- | --- | --- |
| Phase 1 | 각 영역을 터치 / 영역 안에서 좌우로 밀기 | 영역 클릭 · `A`(민호) · `L`(나) · `→`/`Space`(덜 읽은 쪽) · `←`(마지막으로 넘긴 쪽 이전) |
| Phase 2~6 | 터치 · 왼쪽으로 밀기(다음) · 오른쪽으로 밀기(이전) | 클릭 · `→` `Space` `Enter` · `←` |
| 처음부터 | 편지 끝의 "처음부터 다시 읽기" | `Home` |
| 음소거 | 오른쪽 위 아이콘 | `M` |

---

## 14. 배포 (GitHub → Cloudflare Pages)

1. Cloudflare 대시보드 → **Workers & Pages → Create → Pages → Connect to Git** → `letter-book` 저장소 선택
2. 빌드 설정

| 항목 | 값 |
| --- | --- |
| Production branch | `main` |
| Framework preset | `None` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| 환경 변수 | `NODE_VERSION` = `22` |

3. **Save and Deploy**. 이후 연결한 브랜치에 push 할 때마다 자동 배포됩니다. 다른 브랜치에 push 하면 미리보기 주소가 따로 만들어집니다.

이미 다른 브랜치로 연결해 두었다면 **Settings → Builds & deployments → Production branch** 에서 `main` 으로 바꿀 수 있습니다.
`story.json` 과 그림만 바꿔 push 해도 자동 배포됩니다 (`story.json` 은 항상 최신본을 받도록 `_headers` 에 설정).

---

## 15. 검증 내역

Chromium 기반 자동 테스트 (iPhone 13 · Pixel 7 · 1440×900 PC 에뮬레이션):

| 시나리오 | 결과 |
| --- | --- |
| 고양이 이야기를 끝까지 읽은 뒤 개의 이야기 읽기 | 통과 |
| 개의 이야기를 끝까지 읽은 뒤 고양이 이야기 읽기 | 통과 |
| 양쪽을 번갈아 읽기 | 통과 |
| 양쪽 컷 수가 다른 경우 (12컷 / 8컷) | 통과 |
| 한쪽만 완료된 상태에서 대기, 완료 영역 추가 터치 시 변화 없음 | 통과 |
| 두 이야기가 모두 끝난 순간 화면 통합 | 통과 |
| 모바일 위아래 / PC 좌우 분할, 인물이 각자의 방향에서 들어오는 통합 연출 | 통과 |
| 0.06초 간격 연타 시 컷 건너뛰기 없음, 합류 연출 중 연타 무시 | 통과 |
| Comic 모드 컷 추가, Single 모드 교체 | 통과 |
| 편지 쓰기 단계(글씨 → 접기 → 봉투) | 통과 |
| 봉투가 그림 속 자리에서 가운데로 → 개봉 → 펼침 → 스크롤 읽기 → 처음부터 다시 | 통과 |
| 콘솔 오류 | 없음 |

**실기기에서 아직 확인하지 않은 것**: iPhone Safari(WebKit)·Android Chrome 실기기, 소리 재생.

---

## 16. 임시 자료 다시 만들기

```bash
npm run placeholders
```

실제 자료로 모두 교체한 뒤에는 `public/assets/placeholder`, `scripts/` 를 지워도 됩니다.
