# 🧶 Knit Pattern Generator

AI 기반 뜨개질 색상 도안 생성 및 편집 웹 애플리케이션입니다.

## 주요 기능

### ✨ AI 패턴 생성
- 채팅으로 "강아지 도안 만들어줘" 같은 프롬프트 입력
- AI가 고퀄리티 픽셀 아트 도안 생성 (음영, 입체감, 조화로운 배색)
- 권장 그리드 크기 자동 제안
- 미리보기 후 적용/취소 가능

### 🎨 그리드 편집기
- **Canvas 기반 렌더링**: 부드러운 성능
- **편집 도구**:
  - ✏️ 브러시: 셀 색칠
  - 🧹 지우개: 셀 지우기
  - 💧 스포이드: 색상 추출
  - ✋ 팬: 캔버스 이동
- **줌/팬**: 마우스 휠로 줌, 팬 모드로 이동
- **Undo/Redo**: 최대 20단계 되돌리기

### 🎨 팔레트 관리
- 색상 추가/삭제/수정
- 색상 이름 및 HEX 값 편집
- 선택한 색상으로 그리기

### 💬 채팅 인터페이스
- AI와 대화하며 패턴 생성
- 그리드 크기 커스터마이징 (16~200)
- 생성 히스토리 확인
- 모바일에서 토글 가능

### 💾 저장/내보내기
- **자동 저장**: 30초마다 브라우저 localStorage에 자동 저장
- **JSON Export/Import**: 패턴을 JSON 파일로 저장/불러오기
- **PNG Export**: 도안을 PNG 이미지로 내보내기 (그리드 옵션 포함)

## 시작하기

### 설치
```bash
npm install
```

### 개발 서버 실행
```bash
npm run dev
```

서버가 실행되면 브라우저에서 http://localhost:5173 접속

### 빌드
```bash
npm run build
```

## 사용 방법

### 1. 기본 사용법
1. 오른쪽 채팅 패널에서 원하는 패턴 설명 입력
   - 예: "귀여운 강아지 도안 만들어줘, 음영 강조"
2. 그리드 크기 선택 (W/H 조정 가능)
3. "Send" 버튼 클릭
4. AI가 생성한 패턴 미리보기 확인
5. "Apply to Canvas" 클릭하여 편집기에 적용

### 2. 편집하기
1. 툴바에서 브러시 선택
2. 팔레트에서 색상 선택
3. 캔버스를 클릭/드래그하여 셀 색칠
4. Undo/Redo 버튼으로 작업 되돌리기

### 3. AI 설정 (필수)

**OpenAI API 키 설정:**

1. OpenAI API 키 발급: https://platform.openai.com/api-keys
2. 프로젝트 루트의 `.env` 파일 열기
3. API 키 추가:
   ```
   VITE_OPENAI_API_KEY=sk-your-actual-api-key-here
   ```
4. 개발 서버 재시작:
   ```bash
   # Ctrl+C로 서버 중지 후
   npm run dev
   ```

**대체 방법 (Claude AI 사용):**
```
VITE_ANTHROPIC_API_KEY=your-anthropic-api-key-here
```

**참고:** API 키 없이 실행하면 Mock AI가 작동하여 항상 같은 패턴만 생성됩니다.

### 4. 저장/불러오기
- **자동 저장**: 작업 중 자동으로 저장됨
- **수동 저장**: 💾 Save 버튼 클릭
- **JSON Export**: 📄 Export JSON 버튼으로 파일 다운로드
- **JSON Import**: 📁 Import 버튼으로 이전 작업 불러오기
- **PNG Export**: 🖼️ Export PNG 버튼으로 이미지 저장

## 기술 스택

- **React 18** - UI 프레임워크
- **TypeScript** - 타입 안전성
- **Vite** - 빠른 개발 환경
- **Zustand** - 경량 상태 관리
- **Canvas API** - 고성능 렌더링
- **Anthropic Claude API** - AI 패턴 생성

## 프로젝트 구조

```
src/
├── components/       # React 컴포넌트
│   ├── canvas/      # 그리드 편집기 컴포넌트
│   ├── chat/        # 채팅 UI
│   ├── layout/      # 레이아웃 컴포넌트
│   ├── modals/      # 모달 컴포넌트
│   └── palette/     # 팔레트 관리
├── services/        # AI Provider 등
├── stores/          # Zustand 상태 관리
├── types/           # TypeScript 타입 정의
└── utils/           # 유틸리티 함수
```

## 데이터 형식

패턴은 다음 JSON 스키마로 저장됩니다:

```json
{
  "type": "knit_color_chart",
  "version": 1,
  "size": { "w": 64, "h": 64 },
  "palette": [
    { "id": 0, "name": "background", "hex": "#FFFFFF" },
    { "id": 1, "name": "black", "hex": "#000000" }
  ],
  "rows": [
    "0000111222...",
    "0001112223..."
  ],
  "meta": {
    "title": "Pattern Title",
    "style": "cute",
    "notes": "Design notes"
  }
}
```

- `rows`: base36 인코딩 (0-9a-z)으로 색상 ID 표현
- 각 row는 width와 같은 길이
- rows 배열 길이는 height와 동일

## 모바일 지원

- 모바일에서 채팅 패널이 하단에 표시
- "Show/Hide Chat" 버튼으로 토글
- 터치 제스처 지원

## 라이선스

MIT

## 개발자

프로토타입 개발: Claude Code
