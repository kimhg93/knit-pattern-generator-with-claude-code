## 0) 한줄 요약

채팅으로 “강아지 도안 만들어줘” 요청 → AI가 **고퀄리티 픽셀(색상) 도안 초안** 생성(음영/입체감/조화) → 사용자는 **그리드 편집기에서 수정** → **저장/불러오기/PNG 내보내기**. 모바일은 **채팅 패널 토글** 필수.

---

## 1) 목표 / 비목표

### 목표

* AI가 **단조로운 픽셀**이 아니라 **디자인적으로 좋은 도안**(비율/디테일/음영/입체감/조화)을 만들어준다.
* 사용자는 AI 초안을 **쉽게 수정**할 수 있다.
* **모바일 대응**: 도안 편집이 주, 채팅은 **숨김/표시**가 가능해야 한다.
* 백엔드 없이도 돌아가게(로컬 저장 + 파일 export/import).

### 비목표(MVP 제외)

* 로그인/서버 저장/협업
* 이미지 OCR/이미지→도안 자동 변환
* 뜨개 기호(겉뜨기/긴뜨기 등) 중심의 “스티치 차트” 완전 지원(추후 확장)

---

## 2) 핵심 UA (User Activities)

### UA-01: AI로 도안 생성

1. 사용자: 채팅에 “강아지 도안 만들어줘(귀엽게, 음영 강조)” 입력
2. 시스템: 대상에 맞는 **권장 그리드 크기**(예: 64×64) 제안 + 옵션(디테일/색 제한 등)
3. 사용자: “80×80로 해줘, 색은 자유”
4. 시스템: AI가 도안 JSON 생성 → **미리보기** 표시
5. 사용자: “적용” → 편집기에 반영

### UA-02: 변형/재생성

* 사용자: “다른 스타일로 4개 더”
* 시스템: 후보 4개 생성 → 썸네일 선택 → 미리보기 → 적용

### UA-03: 편집

* 브러시로 셀 수정, 지우개/스포이드 사용, Undo/Redo

### UA-04: 저장/내보내기

* 로컬 저장(자동), JSON export/import, PNG export

---

## 3) 기능 요구사항 (FR)

### FR-01 채팅 기반 생성

* 채팅 입력/출력 UI 제공
* 사용자 메시지 → AI 응답(도안 JSON) 수신 → 미리보기에서 적용/취소

### FR-02 그리드 크기 “제안→확정” 플로우

* AI가 대상에 따라 **권장 크기**를 먼저 제안
* 사용자가 원하는 w/h를 지정하면 그 크기로 생성

**기본 휴리스틱(프론트에서 1차 추천 가능)**

* 단순(사과/하트): 32~48
* 얼굴/캐릭터: 64~96
* 전신/복잡: 96~160
  (사용자 “디테일 더”면 +단계)

### FR-03 고퀄리티 생성(음영/입체감/조화)

* 기본 생성 스타일은 “조화로운 배색 + 음영/입체감”
* 옵션: `stylePreset`(cute/minimal/realistic), `shadingLevel`(low/med/high), `detailLevel`

### FR-04 색 정책

* 기본: 색 제한 없음
* 사용 요청 시:

    * “N색으로 제한” → 팔레트 재구성 + 도안 재생성
    * “색 변경” → 지정 색상 교체(팔레트/맵핑 반영)

### FR-05 Variations(옵션)

* 같은 요청에 대해 4개 후보 생성
* 후보 썸네일/미리보기/적용

### FR-06 편집기

* 그리드 렌더링(줌/팬)
* 브러시/지우개/스포이드
* 팔레트 추가/삭제/색 변경
* Undo/Redo 최소 20단계

### FR-07 프로젝트

* 로컬 자동 저장 (최근 1개 또는 최근 N개)
* JSON export/import
* PNG export(셀 크기 옵션, 그리드 라인 옵션)

### FR-08 모바일 UX

* 모바일에서 채팅 패널을 **숨김/표시 토글**
* 채팅 오픈 상태에서도 도안 미리보기/적용이 가능해야 함

---

## 4) AI 응답 포맷(필수 스키마)

좌표 리스트 금지(기본). **rows 기반** 고정.

```json
{
  "type": "knit_color_chart",
  "version": 1,
  "size": { "w": 80, "h": 80 },
  "palette": [
    { "id": 0, "name": "bg", "hex": "#FFFFFF" },
    { "id": 1, "name": "outline", "hex": "#1A1A1A" },
    { "id": 2, "name": "shade1", "hex": "#C8A27A" }
  ],
  "rows": [
    "0000011111222....",
    "0000111222333...."
  ],
  "meta": {
    "title": "Dog",
    "style": "cute_shaded",
    "notes": "emphasize shading and depth"
  }
}
```

### 검증 규칙(프론트 필수)

* `rows.length === h`
* 각 row 길이 `=== w`
* row의 문자/토큰이 palette id 범위 내
* palette에 `id=0(bg)`는 반드시 존재

> rows 문자 인코딩은 단순하게 시작: `0-9`까지만 지원하면 w/h가 큰 경우 팔레트 10색 제한이 생김.
> 해결: `base36(0-9a-z)` 또는 `comma-separated 숫자` 방식 중 택1.
> MVP 추천: **base36**.

---

## 5) UX 설계(화면/컴포넌트)

### IA(정보구조)

* 단일 페이지

    * TopBar (프로젝트/저장/불러오기/내보내기/Undo/Redo/채팅토글)
    * Canvas 영역(편집기)
    * Chat 패널(데스크탑 고정 / 모바일 드로어)

### 데스크탑 레이아웃

* 좌: Canvas 70%
* 우: Chat 30%

### 모바일 레이아웃

* Canvas 전체
* 채팅은 **Bottom Sheet/Drawer**로 토글
* 미리보기 모달은 화면 중앙/전체

### UX 규칙

* AI 결과는 **즉시 덮어쓰기 금지** → 반드시 미리보기(Apply/Cancel)
* Variations는 4개 썸네일 리스트 → 선택 시 큰 미리보기

---

## 6) React 구현 설계(권장)

### 스택

* React + TypeScript + Vite
* 상태: Zustand(추천)
* 렌더링: **Canvas 기반** (성능/줌/PNG export 유리)
* 색상 선택: 기본 `<input type="color">`로 MVP 가능

### 주요 컴포넌트

* `AppShell`

    * `TopBar`
    * `Workspace`

        * `GridCanvas` (canvas 렌더 + input)
        * `ToolBar` (brush/eraser/eyedropper, zoom)
        * `PalettePanel`
        * `ChatPanel`(desktop)
    * `ChatDrawer`(mobile)
    * `AiPreviewModal`
    * `VariationsModal`

### 상태 모델(예시)

* `project`

    * `title, author`
    * `w, h`
    * `palette[]`
    * `grid: Uint8Array` (내부 저장) + serialize/deserialize rows(base36)
* `ui`

    * `chatOpen`
    * `tool`
    * `selectedColorId`
    * `zoom, pan`
* `history`

    * `past[], present, future[]` (Undo/Redo)

---

## 7) AI 연동(백엔드 없이)

현실적인 옵션 2개 중 MVP는 A.

* **A안(개발용)**: 사용자가 개인 API 키를 설정(로컬 저장) → 프론트에서 직접 호출
* **B안(배포용 추천)**: 서버리스 프록시(Cloudflare Worker/Vercel Edge)로 키 보호
  → 구현은 `AiProvider` 인터페이스로 추상화해서 A→B 교체 가능하게.

---

## 8) 수용 기준(AC)

* AC1: “강아지 도안 만들어줘” → 권장 크기 제안/확정 → AI 생성 → 미리보기 → 적용
* AC2: Apply 취소하면 기존 도안 유지
* AC3: 모바일에서 채팅 토글 가능, 편집 끊김 없음
* AC4: Undo/Redo 20단계 이상
* AC5: JSON export/import로 동일 도안 재현
* AC6: PNG export 결과가 현재 도안과 동일

---

## 9) 구현 작업 분해(TODO)

1. 레이아웃/모바일 토글
2. 캔버스 렌더 + 브러시/지우개/스포이드
3. 팔레트 관리
4. Undo/Redo
5. 프로젝트 저장/불러오기 + JSON import/export
6. PNG export
7. 채팅 UI + AI provider + validator + preview apply/cancel
8. variations(옵션)

---

## 코드 에이전트에게 주는 “실행 지시문”(복붙용)

```text
너는 React(TypeScript)로 “뜨개 색상 도안 생성/편집 SPA”를 구현한다.

필수 기능:
- 화면: TopBar + Canvas editor + Chat panel
- 데스크탑: Canvas(좌) + Chat(우) 분할
- 모바일: Chat을 Drawer/BottomSheet로 토글 가능
- 채팅: 사용자가 “강아지 도안 만들어줘” 입력하면 AI 호출 → 도안 JSON 수신 → PreviewModal에서 Apply/Cancel
- AI는 rows 기반 JSON 스키마로만 응답하도록 강제하고, 프론트에서 validator로 size/rows/palette 검증한다.
- editor: canvas 기반 그리드 렌더(줌/팬), 브러시/지우개/스포이드, 팔레트 추가/삭제/색변경, Undo/Redo(>=20)
- 프로젝트: localStorage autosave + JSON export/import
- export: PNG export (셀 크기 옵션, 그리드 라인 옵션)
- AI: MVP는 프론트에서 직접 호출 가능하게 하되 AiProvider 인터페이스로 추상화하여 서버리스 프록시로 교체 가능하게 한다.
- 그리드 크기 제안: 대상 복잡도 기반 기본 휴리스틱을 사용해 기본 w/h를 추천하고 사용자가 변경 가능하게 한다.

데이터:
- 내부 grid는 Uint8Array로 관리, 직렬화는 rows(base36)로 export/import.
- palette id=0(bg)는 고정.
- 적용/재생성은 Undo 스택에 하나의 스냅샷으로 들어가야 한다.

산출물:
- Vite + React + TS 프로젝트 구조 제안
- 핵심 컴포넌트 및 Zustand store 코드
- canvas 렌더/이벤트 처리 코드(셀 좌표 계산, 드래그 페인팅)
- JSON validate/parse/serialize 코드
- PNG export 코드
- 반응형 레이아웃 + 모바일 chat drawer 구현
```

