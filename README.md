# 편지가 도착했어요 — 인터랙티브 그림책

화면을 누를 때마다 그림이 한 컷씩 넘어가는 모바일 중심 디지털 그림책입니다.
마지막 장면에서는 손으로 그린 편지봉투를 열어 편지를 읽습니다.

- **Vite + React + Framer Motion**, 서버·DB·회원가입 없는 정적 사이트
- 이야기·이미지·연출은 모두 `public/story.json` 한 파일에서 관리합니다. **코드 수정 없이** 이야기를 다시 짤 수 있습니다.
- 지금 들어 있는 그림과 소리는 모두 **임시 자료**입니다 (`public/assets/placeholder`, `public/assets/sound`).

```
표지 → 이야기 → 그림컷 순차 재생 → 마지막 장면 → 편지 열기 → 편지 읽기 → 엔딩
```

---

## 1. 실행하기

```bash
npm install
```

```bash
npm run dev
```

개발 서버 주소(기본 `http://localhost:5173`)를 엽니다. 같은 와이파이의 휴대폰에서는 터미널에 나오는 `Network` 주소로 접속하면 됩니다.

```bash
npm run build
```

결과물은 `dist/` 에 생성됩니다. `npm run preview` 로 빌드 결과를 확인할 수 있습니다.

**특정 장면 바로 보기**: 주소 끝에 `#장면ID` 를 붙입니다. 예: `http://localhost:5173/#letter`

---

## 2. 폴더 구조

```
public/
  story.json              ← 이야기 전체 (장면 순서, 이미지, 연출, 글, 소리)
  assets/
    placeholder/          ← 임시 그림 (실제 그림으로 교체)
    sound/                ← 임시 효과음·배경음
  _headers                ← Cloudflare Pages 캐시 설정
src/
  components/             ← 화면 로직 (Book, Scene, Layer, LetterScene …)
  lib/                    ← story.json 정리, 배치 계산, 사전 로딩, 사운드, 애니메이션 정의
scripts/                  ← 임시 그림·소리 생성 스크립트 (실제 자료가 생기면 필요 없음)
```

---

## 3. 이미지 교체하기

1. 그림 파일을 `public/assets/` 아래 원하는 폴더에 넣습니다. 예: `public/assets/art/01-hill.png`
2. `public/story.json` 에서 해당 경로를 바꿉니다. 경로는 `public/` 기준이며 앞에 `/` 를 붙이지 않습니다.

```json
"image": "assets/art/01-hill.png"
```

3. 저장 후 새로고침하면 반영됩니다. 코드 수정은 필요 없습니다.

### 그림 준비 요령

| 항목 | 권장 |
| --- | --- |
| 형식 | 바탕 그림은 JPG/PNG/WebP, 위에 얹는 요소(고양이, 말풍선 등)는 **투명 배경 PNG/WebP** |
| 해상도 | 휴대폰 화면에서 선이 뭉개지지 않도록 **가로 1200~1600px** 이상 (레티나 대응) |
| 용량 | 한 장 500KB 이하 권장. 연필 스케치는 흑백 PNG 나 품질 80 정도의 WebP 가 가볍습니다 |
| 비율 | 자유입니다. 그림은 **원본 비율 그대로** 화면 안에 들어가도록 맞춰지고, 잘리지 않습니다 |
| 편지봉투 | `back`, `front`, `flap` 세 장을 **같은 캔버스 크기**로 그려서 겹쳤을 때 맞도록 합니다 (아래 6장 참고) |

---

## 4. story.json 구조

```json
{
  "meta":  { … 전체 설정 … },
  "sound": { … 배경음악·공통 효과음 … },
  "scenes": [ { … 장면 1 … }, { … 장면 2 … } ]
}
```

### 4-1. meta (전체 설정)

| 키 | 기본값 | 설명 |
| --- | --- | --- |
| `title` | | 브라우저 탭 제목 |
| `background` | `#ffffff` | 기본 배경색 |
| `transition` | `{ "type": "fade", "duration": 700 }` | 장면에 전환을 따로 적지 않았을 때 쓰는 기본 전환 |
| `preloadAhead` | `3` | 현재 장면 다음으로 미리 불러둘 장면 수 |
| `padding` | `20` | 화면 가장자리와 그림 사이 여백(px) |
| `maxFrameWidth` | `1100` | PC 에서 그림이 너무 커지지 않도록 하는 최대 너비(px) |
| `progress` | `true` | 하단의 흐릿한 진행 표시 |
| `startHint` | `화면을 눌러 넘겨보세요` | 표지에 잠시 후 나타나는 안내 |
| `restartLabel` | `처음부터 다시 읽기` | 엔딩의 다시 읽기 문구 |

### 4-2. 장면(scene) 항목

| 키 | 설명 |
| --- | --- |
| `id` | 장면 ID. 주소 `#id` 로도 쓰입니다 |
| `type` | `cover` · `illustration` · `animated` · `interactive` · `letter` · `ending` |
| `image` | 바탕 그림 경로. **이 그림의 비율이 장면 프레임의 비율**이 됩니다 |
| `aspect` | 바탕 그림 없이 레이어만 쓸 때 프레임 비율. 예: `"3:4"` |
| `animation` | 바탕 그림에 줄 애니메이션 (5장 참고) |
| `transition` | 이 장면으로 **들어올 때**의 전환. 뒤로 갈 때는 같은 전환이 반대로 재생됩니다 |
| `background` | 장면 배경색 |
| `layers` | 바탕 위에 얹는 추가 이미지·글 레이어 |
| `panels` | 여러 컷을 세로/가로로 자동 배치 (컷툰 형식) |
| `text` | 그림 아래(또는 위, 그림 속)에 놓이는 글 |
| `sound` | 장면에 들어올 때 한 번 재생할 효과음 |
| `advance` | 다음 장면으로 넘어가는 조건 |

### 4-3. 장면 유형

| type | 용도 | 특징 |
| --- | --- | --- |
| `cover` | 표지 | 진행 표시가 숨겨지고, 잠시 후 `startHint` 가 흐릿하게 나타납니다. 첫 터치에 소리가 켜집니다 |
| `illustration` | 일반 그림컷 | |
| `animated` | 애니메이션 장면 | 레이어·패널 연출을 주로 쓰는 장면 (동작은 illustration 과 같고 구분용 이름) |
| `interactive` | 터치 인터랙션 | `advance.type: "hotspot"` 과 함께 씁니다 |
| `letter` | 편지 장면 | 6장 참고 |
| `ending` | 엔딩 | 화면을 눌러도 넘어가지 않고, "처음부터 다시 읽기" 가 나타납니다 |

### 4-4. 한 장면 = 한 컷이 아닙니다

화면을 한 번 누를 때마다 **장면 안의 다음 단계(step)** 가 먼저 나타나고, 마지막 단계까지 보였을 때 다음 장면으로 넘어갑니다.

- 레이어·패널·글에 `"step": 1`, `"step": 2` … 를 적으면 누를 때마다 순서대로 등장합니다.
- `step` 이 없으면 `0` 이며 장면과 함께 바로 보입니다.
- 뒤로 가면 단계가 하나씩 거꾸로 사라지고, 이전 장면으로 돌아가면 그 장면의 마지막 단계 상태로 보입니다.

이렇게 하면 한 컷 전체 보여주기, 세 컷 순서대로 등장시키기, 정지된 그림 속 작은 요소만 움직이기를 자유롭게 섞을 수 있습니다.

### 4-5. layers (여러 이미지 레이어)

위치와 크기는 **프레임(바탕 그림) 기준 %** 입니다. 화면 크기가 바뀌어도 그림 속 같은 자리에 머뭅니다.

```json
"layers": [
  {
    "id": "cat",
    "src": "assets/art/cat.png",
    "x": 50, "y": 45,
    "width": 30,
    "step": 0,
    "z": 2,
    "animation": [ { "type": "fade", "delay": 200 }, { "type": "floating", "amplitude": 0.4 } ]
  }
]
```

| 키 | 설명 |
| --- | --- |
| `x`, `y` | 레이어 **왼쪽 위 모서리**의 위치 (프레임 너비/높이의 %) |
| `width` | 프레임 너비 대비 % (높이는 이미지 비율대로 자동) |
| `height` | 필요할 때만. 프레임 높이 대비 % |
| `z` | 겹침 순서 (클수록 위) |
| `step` | 몇 번째 터치에 나타날지 |
| `sound` | 이 레이어가 나타날 때 재생할 효과음 |
| `text` | `src` 대신 글을 넣으면 글 레이어가 됩니다. `size`(프레임 너비 대비 %, 기본 4), `align`, `font`(`serif`·`hand`), `color` |
| `tap` | 눌렀을 때 반응 (4-8 참고) |

> 위치를 잡는 요령: 바탕 그림을 그림 프로그램에서 열어 얹을 요소의 왼쪽 위 좌표(px)를 확인한 뒤 `x = 좌표X ÷ 그림너비 × 100`, `y = 좌표Y ÷ 그림높이 × 100` 으로 계산합니다.

### 4-6. panels (컷툰처럼 여러 컷 배치)

여러 컷의 원본 비율을 유지한 채 세로(또는 가로)로 쌓고, 화면에 맞게 크기를 계산합니다. 좌표를 따로 적을 필요가 없습니다.

```json
"panels": {
  "direction": "column",
  "gap": 2.5,
  "reveal": "tap",
  "items": [
    { "src": "assets/art/03-a.png", "animation": "fade" },
    { "src": "assets/art/03-b.png", "animation": "sequential", "sound": "assets/sound/knock.mp3" },
    { "src": "assets/art/03-c.png", "animation": { "type": "wipe", "from": "left" } }
  ]
}
```

| 키 | 설명 |
| --- | --- |
| `direction` | `column`(세로로 쌓기) · `row`(가로로 나란히) |
| `gap` | 컷 사이 간격 (프레임 너비 또는 높이의 %) |
| `reveal` | `tap`: 누를 때마다 한 컷씩 · `auto`: 들어오자마자 `stagger`(ms) 간격으로 차례로 · `all`: 한꺼번에 |
| `items` | 각 컷. `src`, `animation`, `sound`, `step`(직접 지정 시) |

패널과 레이어를 함께 쓸 수 있습니다. 예: 두 컷을 나란히 두고 그 위에 말풍선 레이어를 `step` 1, 2 로 순서대로 얹기 (`story.json` 의 `who` 장면).

### 4-7. text (글)

```json
"text": "한 줄이면 이렇게.\n줄바꿈은 \\n 으로."
```

```json
"text": [
  { "content": "편지가 도착했어요", "style": "title" },
  { "content": "글·그림 ○○○", "style": "small" },
  { "content": "누르면 나타나는 문장", "step": 1 },
  { "content": "그림 속 글", "position": "over", "x": 8, "y": 6, "width": 60, "size": 4.5, "font": "hand" }
]
```

| 키 | 설명 |
| --- | --- |
| `style` | `title` · `caption`(기본) · `small` · `hint` |
| `position` | `below`(그림 아래, 기본) · `above`(그림 위) · `over`(그림 속, `x`/`y`/`width`/`size` 로 배치) |
| `font` | `serif`(기본, 고운바탕) · `hand`(나눔손글씨 펜) |
| `step`, `animation`, `align` | 레이어와 같습니다 |

### 4-8. advance (다음 장면 진행 조건)

| 값 | 동작 |
| --- | --- |
| `"tap"` (기본) | 화면을 누르거나 스와이프하면 다음으로 |
| `{ "type": "hotspot", "target": "레이어id", "hint": "…", "autoNext": 1200 }` | 지정한 레이어를 눌러야 다음으로 넘어갈 수 있습니다. 다른 곳을 누르면 대상이 살짝 흔들리며 `hint` 가 나타납니다. `autoNext`(ms)를 적으면 누른 뒤 그 시간 후 자동으로 넘어가고, 생략하면 한 번 더 눌러 넘어갑니다 |
| `{ "type": "auto", "delay": 4000 }` | 지정 시간 후 자동으로 넘어갑니다. 독자가 속도를 정하는 그림책 특성상 꼭 필요한 곳에만 쓰세요 |
| `"none"` | 넘어가지 않습니다 (엔딩 기본값) |

스와이프로 앞뒤 이동은 어떤 조건에서도 막히지 않아 독자가 갇히지 않습니다.

hotspot 레이어의 `tap` 설정:

```json
"tap": {
  "effect": "wiggle",
  "swap": "assets/art/cat-awake.png",
  "sound": { "src": "assets/sound/meow.mp3", "volume": 0.6 }
}
```

`effect`: `wiggle`(살짝 흔들림) · `pop`(살짝 커짐) · `bounce`(살짝 뜀) · `none`. `swap` 을 적으면 누른 뒤 그 그림으로 부드럽게 바뀝니다.

---

## 5. 애니메이션

### 5-1. 장면 전환 (`transition`)

```json
"transition": { "type": "pageTurn", "duration": 900 }
```

| type | 효과 |
| --- | --- |
| `fade` | 서서히 겹쳐지며 바뀝니다 (기본) |
| `pageTurn` | 왼쪽을 축으로 종이를 넘기듯 바뀝니다. 뒤로 가면 종이가 되돌아옵니다 |
| `slide` | 다음 그림이 옆에서 들어옵니다 |
| `zoom` | 살짝 확대된 상태에서 제자리로 가라앉으며 나타납니다 |
| `none` | 효과 없이 즉시 바뀝니다 |

### 5-2. 그림·레이어 애니메이션 (`animation`)

문자열 하나, 객체 하나, 또는 **배열**로 여러 개를 조합할 수 있습니다. 배열에서는 "등장" 효과 1개 + "계속 움직임" 효과 여러 개가 함께 적용됩니다.

```json
"animation": [ { "type": "fade", "delay": 300 }, { "type": "floating", "amplitude": 0.5 } ]
```

**등장 효과**

| type | 효과 | 옵션 (기본값) |
| --- | --- | --- |
| `fade` | 서서히 나타남 | `duration` 800, `delay` 0 |
| `slide` | 옆에서 미끄러지며 나타남 | `from`: `left`·`right`·`top`·`bottom` (right), `distance` 14(자기 크기의 %), `duration` 900 |
| `sequential` | 살짝 떠오르며 나타남 (순차 등장용) | `distance` 10(px), `duration` 700 |
| `zoomIn` | 아주 조금 커지며 나타남 (말풍선 등) | `from` 0.94, `duration` 700 |
| `wipe` | 펜으로 그어 나가듯 한쪽부터 드러남 | `from`: `left`·`right`·`top`·`bottom`, `duration` 1400 |
| `none` | 즉시 나타남 | |

**계속되는 움직임**

| type | 효과 | 옵션 (기본값) |
| --- | --- | --- |
| `floating` | 위아래로 아주 미세하게 떠다님 | `amplitude` 0.6(프레임 너비의 %), `rotate` 0.6(도, 0 이면 회전 없음), `duration` 4200 |
| `sway` | 좌우로 살짝 흔들림 (풀, 꼬리 등) | `angle` 1.5(도), `origin` "50% 100%", `duration` 3600 |
| `zoom` | 장면을 천천히 확대 (그림 밖으로는 넘치지 않음) | `from` 1, `to` 1.12, `origin` "50% 50%", `duration` 9000 |

**순차 등장(Sequential Reveal)** 은 두 가지 방법이 있습니다.
- 누를 때마다: 레이어/패널에 `step` 지정, 또는 `panels.reveal: "tap"`
- 자동으로 차례차례: `panels.reveal: "auto"` + `stagger`, 또는 레이어마다 `delay` 를 다르게

모든 시간 단위는 **밀리초(ms)** 입니다. 기기에서 "동작 줄이기" 를 켠 독자에게는 모든 움직임이 짧은 페이드로 바뀝니다.

---

## 6. 편지 장면

```json
{
  "id": "letter",
  "type": "letter",
  "envelope": {
    "back":  "assets/art/envelope-back.png",
    "flap":  "assets/art/envelope-flap.png",
    "front": "assets/art/envelope-front.png"
  },
  "letter": {
    "image": null,
    "font": "hand",
    "fontSize": 25,
    "paper": "#fffdf9",
    "lined": true,
    "maxWidth": 560,
    "greeting": "작은 고양이에게,",
    "body": ["첫 문단", "둘째 문단\n줄바꿈"],
    "closing": "언제나 너의 창가에서,",
    "signature": "달이",
    "date": "겨울밤"
  }
}
```

**연출 순서**: ① 봉투 등장 → ② 독자가 봉투(또는 화면)를 누름 → ③ 덮개가 천천히 열림 → ④ 편지지가 위로 미끄러져 나옴 → ⑤ 화면 중앙으로 와서 접힌 종이가 펼쳐짐 → ⑥ 읽기.
읽는 중에는 편지지 안을 위아래로 스크롤할 수 있고, 편지지 **바깥**을 누르거나 스와이프하면 엔딩으로 넘어갑니다.

### 봉투 그림 세 장 그리는 법

세 장 모두 **같은 캔버스 크기**(예: 1000×640)로, 투명 배경 PNG 로 그립니다.

| 파일 | 내용 |
| --- | --- |
| `back` | 봉투 뒷면(안쪽). 봉투 전체 사각형 |
| `front` | 앞쪽 주머니. 아래쪽 V 자 모양 부분만 (위쪽은 투명) |
| `flap` | 닫힌 상태의 덮개. 위쪽 역삼각형 부분만 (나머지는 투명). 위쪽 가장자리를 축으로 뒤집히며 열립니다 |

### 손편지 이미지로 쓰기

직접 쓴 손편지를 스캔했다면 `letter.image` 에 경로를 넣으면 됩니다. 이미지가 있으면 텍스트 항목보다 우선합니다. 세로로 길면 자동으로 스크롤됩니다.

```json
"letter": { "image": "assets/art/letter.png" }
```

예시 파일: `assets/placeholder/letter-handwritten.svg`

### 텍스트로 쓰기

| 키 | 설명 |
| --- | --- |
| `font` | `hand`(나눔손글씨 펜, 기본) · `serif`(고운바탕) |
| `fontSize` | 글자 크기(px) |
| `paper` | 편지지 색 |
| `lined` | 줄 노트 무늬 (`false` 로 끄기) |
| `body` | 문단 배열, 또는 빈 줄(`\n\n`)로 문단을 나눈 문자열 |

---

## 7. 사운드

```json
"sound": {
  "bgm":          { "src": "assets/sound/bgm.mp3", "volume": 0.25 },
  "pageTurn":     { "src": "assets/sound/page-turn.mp3", "volume": 0.5 },
  "envelopeOpen": { "src": "assets/sound/envelope-open.mp3", "volume": 0.7 },
  "letterSlide":  { "src": "assets/sound/letter-slide.mp3", "volume": 0.6 },
  "pageTurnOn": "all",
  "startMuted": false
}
```

- 소리는 **독자의 첫 터치 이후에만** 재생됩니다 (모바일 브라우저 자동재생 정책 준수). 배경음악은 첫 터치 후 2.5초에 걸쳐 서서히 커집니다.
- 오른쪽 위의 작은 스피커 아이콘(또는 키보드 `M`)으로 음소거합니다. 선택은 기기에 기억됩니다.
- `pageTurnOn`: `all`(모든 장면 전환에서 넘김 소리) · `pageTurn`(pageTurn 전환에서만).
- 필요 없는 항목은 지우거나 `null` 로 두면 됩니다. 소리 항목이 하나도 없으면 음소거 버튼도 나타나지 않습니다.
- 장면별 효과음: 장면의 `sound`(들어올 때), 레이어/패널의 `sound`(나타날 때), `tap.sound`(눌렀을 때).
- 파일 형식은 **MP3 또는 AAC(m4a)** 를 권장합니다 (iOS·Android 모두 재생). 지금 들어 있는 WAV 는 임시입니다.
- 아이폰의 무음 스위치가 켜져 있으면 iOS 정책상 소리가 나지 않습니다.

---

## 8. 조작

| 동작 | 모바일 | PC |
| --- | --- | --- |
| 다음 | 화면 터치 · 왼쪽으로 스와이프 | 클릭 · `→` · `Space` · `Enter` · `PageDown` |
| 이전 | 오른쪽으로 스와이프 | `←` · `PageUp` · `Backspace` |
| 처음으로 | 엔딩의 "처음부터 다시 읽기" | `Home` |
| 음소거 | 오른쪽 위 아이콘 | `M` |

자동 재생은 없습니다. 독자가 누르는 만큼만 이야기가 진행됩니다.

---

## 9. 배포 (GitHub → Cloudflare Pages)

1. 이 저장소를 GitHub 에 push 합니다.
2. Cloudflare 대시보드 → **Workers & Pages** → **Create** → **Pages** → **Connect to Git** 에서 저장소를 선택합니다.
3. 빌드 설정:

| 항목 | 값 |
| --- | --- |
| Framework preset | `None` (또는 `Vite`) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| 환경 변수 | `NODE_VERSION` = `22` (저장소의 `.nvmrc` 로도 인식됩니다) |

4. **Save and Deploy**. 이후에는 연결한 브랜치에 push 할 때마다 자동으로 다시 배포됩니다.

> `story.json` 이나 그림을 바꾼 뒤에도 GitHub 에 push 하면 자동 배포됩니다. 코드 수정은 필요 없습니다.
> `public/_headers` 에서 `story.json` 은 항상 최신본을 받도록, 빌드된 JS 는 오래 캐시하도록 설정해 두었습니다. 그림 파일은 1시간 캐시이므로, 같은 파일명으로 그림을 바꿨는데 바로 반영되지 않으면 파일명을 바꾸는 것이 가장 확실합니다.

---

## 10. 검증 내역

임시 이미지로 아래 항목을 확인했습니다 (Chromium 기반 자동 테스트, iPhone 13 · Pixel 7 · 1440×900 PC 화면 에뮬레이션).

| 항목 | 결과 |
| --- | --- |
| 터치로 다음 컷, 좌우 스와이프로 앞뒤 이동 | 확인 |
| 장면 내 단계(step) 순차 등장과 뒤로 가기 시 역순 | 확인 |
| fade · pageTurn · slide · zoom · none 전환 | 확인 |
| floating · zoom · wipe · zoomIn · sequential 레이어 애니메이션 | 확인 |
| 그림 원본 비율 유지 (3:4, 16:9, 1:1, 12:5 세 컷 세로 배치, 3:4 두 컷 가로 배치) | 확인 |
| 터치 장면: 대상 외 터치 시 진행되지 않고 힌트 표시, 대상 터치 시 그림 교체 | 확인 |
| 편지봉투 개봉 → 편지지 상승 → 중앙에서 펼침 → 스크롤 읽기 | 확인 |
| 편지에서 뒤로 왔다가 다시 앞으로 (읽기 상태로 복귀) | 확인 |
| PC 키보드 조작, 엔딩의 처음부터 다시 읽기 | 확인 |
| 동작 줄이기(reduced motion) 설정 시 편지 연출 완료 | 확인 |
| 다음 장면 이미지 사전 로딩 (decode 완료 후 표시) | 구현 |
| 콘솔 오류 | 없음 |

**아직 실기기에서 확인하지 않은 것**: 실제 iPhone Safari(WebKit)와 Android Chrome 실기기, 소리 재생. 배포 후 실기기에서 한 번 넘겨 보시길 권합니다. 특히 확인할 점은 아이폰의 노치·홈 인디케이터 여백, 스와이프 감도, 무음 스위치 상태의 소리입니다.

---

## 11. 임시 자료 다시 만들기

```bash
npm run placeholders
```

`scripts/make-placeholders.mjs`, `scripts/make-sounds.mjs` 가 임시 그림과 소리를 다시 생성합니다. 실제 자료로 모두 교체한 뒤에는 `public/assets/placeholder`, `scripts/` 를 지워도 됩니다.
