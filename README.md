# DDS 치과 재료 스마트 검색 및 주문 시스템 🦷

`dds.pdf`의 413개 치과 재료 품목 데이터를 기반으로 한글, 영어, 초성 및 품목코드로 실시간 검색하고 주문서를 작성/배포할 수 있는 정적 웹 애플리케이션입니다. **GitHub Pages**를 통해 손쉽게 무료 배포할 수 있습니다.

---

## 🌟 주요 기능

1. **초고속 다국어 & 초성 검색 엔진**
   - **한글 검색**: 레진, 마스크, 알지네이트, 리도카인, 봉합사, 버, 석션팁 등
   - **영어 검색**: Resin, Mask, Alginate, Bur, Lidocaine, Suture, 3M, Dentsply 등
   - **초성 검색**: `ㄹㅈ` (레진), `ㅁㅅㅋ` (마스크), `ㅂ` (버), `ㅇㅈㄴㅇㅌ` (알지네이트) 등
   - **품목 코드 & 연번 검색**: `THSA-DS`, `MDCHEMILB-DS`, `No. 43` 등

2. **품목군 & 제조사 스마트 필터링**
   - 소모품, 마취제, 엔도, 보철, 보존, 인상재, 의약품 등 카테고리별 칩 필터
   - 3M, Mani, 오스템, 메디클러스, Shofu 등 주요 제조사별 필터 및 가나다/가격 정렬

3. **스마트 주문서 작성 & 내보내기 (치과 업무 효율화)**
   - **주문 담기**: 수량 조절 및 선택 품목 관리 (LocalStorage 자동 저장)
   - **주문서 텍스트 복사**: 카카오톡, 덴올몰, 영업사원 문자전송용 양식 자동 생성
   - **CSV (엑셀) 다운로드**: 한글 깨짐 방지 UTF-8 BOM 적용 CSV 다운로드
   - **주문서 인쇄**: 출력용 발주서 양식 바로 인쇄

4. **반응형 뷰 모드**
   - 카드 뷰 (Grid) & 테이블 뷰 (List) 원클릭 토글
   - 모바일, 태블릿, PC 완벽 대응 모던 럭셔리 메디컬 UI/UX

---

## 🚀 GitHub Pages 배포 방법

이 프로젝트는 별도의 서버(Node.js 등) 구축 없이 GitHub 정적 페이지(GitHub Pages)로 1분 만에 배포할 수 있습니다.

### Step 1. GitHub 저장소 생성 및 푸시
```bash
# 1. git 초기화
git init

# 2. 파일 스테이징 및 커밋
git add .
git commit -m "Feat: DDS 치과 재료 검색 및 주문 시스템 구축"

# 3. GitHub 브랜치 설정 및 원격 저장소 연결 (username과 repository-name 변경)
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USERNAME/ddsorder.git
git push -u origin main
```

### Step 2. GitHub Pages 활성화
1. 생성한 GitHub 저장소의 **Settings** 탭으로 이동합니다.
2. 좌측 메뉴에서 **Pages**를 클릭합니다.
3. **Build and deployment** 섹션의 **Source**에서 `Deploy from a branch`를 선택합니다.
4. **Branch**를 `main` / `/ (root)`로 선택하고 **Save**를 클릭합니다.
5. 1~2분 후 생성되는 URL (예: `https://YOUR_GITHUB_USERNAME.github.io/ddsorder/`)로 접속하면 배포가 완료됩니다!

---

## 📁 주요 파일 구조

```
ddsorder/
├── index.html            # 메인 웹페이지
├── style.css             # 메디컬 럭셔리 디자인 시스템 CSS
├── app.js                # 한영/초성 검색, 필터, 장바구니 및 내보내기 스크립트
├── dds_items.js          # dds.pdf에서 정밀 추출한 413개 품목 데이터셋
├── dds_items.json        # raw JSON 데이터셋
├── dds.pdf               # 원본 치과 재료 PDF 목록 파일
└── README.md             # 프로젝트 설명 및 배포 가이드
```
