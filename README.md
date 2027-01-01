# 상가관리 근무일지 PWA — GitHub Pages

## 설치
1. ZIP 파일을 압축 해제합니다. 안의 파일들을 GitHub 저장소 루트에 업로드합니다. `index.html`이 저장소 루트에 있어야 합니다.
2. Settings → Pages → Deploy from a branch → main / (root) → Save. 배포 후 Visit site를 누릅니다.
3. 앱에서 연동 설정을 열고 기존 Google Apps Script 웹 앱 URL(https://script.google.com/macros/s/…/exec)과 64자리 연결키를 입력합니다. 기존 연결 정보가 있으면 setup을 다시 실행하거나 새로 배포할 필요 없습니다.
4. 달력에 기존 기록이 표시되는지 확인하세요. 시험 날짜에 작성 및 사진 저장·수정 후 Google Sheets 및 Drive에서 확인합니다.
5. 정상 작동이 확인된 후 갤럭시 Chrome 메뉴 → 홈 화면에 추가/앱 설치.

## 중요 사항
- GitHub Pages 소스는 공개됩니다. 개인 정보, 연결키, 실제 근무일지, 사진을 GitHub에 업로드하지 않습니다.
- 연결키는 이 기기 브라우저의 저장소에 저장되며, Google 웹 앱에 직접 전송됩니다. 안전한 개인 기기에서만 사용하세요.
- 기존 Google Apps Script, 시트 및 사진 폴더는 변경하지 않습니다. Code.gs는 최초 설치 또는 복구용 참조 사본입니다.
- Google Content Service의 리디렉션을 따르는 단순 CORS POST 방식입니다. 실제 배포 URL에서 브라우저의 CORS 정책 때문에 실패하는 경우에는 별도 프록시가 필요할 수 있습니다. 연결 실패 화면의 문구를 알려주세요. 기존 OpenAI 버전은 먼저 삭제하지 마세요.
- 인터넷 연결 상태에서 저장·조회할 수 있습니다. 오프라인 상태에서는 앱 화면만 표시될 수 있으며 Google 데이터 저장은 되지 않습니다.
- 사진은 스마트폰에서 JPEG로 압축해 한 날짜 최대 5장 저장합니다. 근무일지 수정 이력은 Google Sheets에 보관됩니다.
