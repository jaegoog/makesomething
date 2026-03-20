# KEC / 산업안전보건법 RAG 챗봇 (스켈레톤)

PDF, Word(`.docx`), Excel(`.xlsx`/`.xls`)을 텍스트로 추출해 청크·임베딩한 뒤, 질문과 유사한 구절을 검색해 LLM이 답하도록 하는 **RAG(Retrieval-Augmented Generation)** 구조입니다.

## 아키텍처 요약

| 단계 | 역할 |
|------|------|
| 수집 | KEC, 산업안전보건법, 질의회신 사례집 등 **합법적으로 확보한** 원문 파일 |
| 파싱 | PDF → `pdf-parse`, DOCX → `mammoth`, Excel → `xlsx`(시트별 텍스트화) |
| 청킹 | 고정 길이 + 겹침(overlap)으로 조문·표가 잘리지 않도록 조정 가능 |
| 임베딩 | OpenAI Embeddings API (환경변수로 모델 변경) |
| 저장 | 로컬 JSON 벡터 저장소(MVP). 운영 시 Postgres+pgvector, Pinecone 등으로 교체 권장 |
| 답변 | 질문 임베딩 → 코사인 유사도 Top-K → 시스템 프롬프트로 **인용·근거만** 답변 유도 |

코드 레이어: `domain`(포트) → `application`(유스케이스) → `infrastructure`(구현체).

## 사전 요건

- Node.js 20+
- OpenAI API 키 (또는 `EmbeddingModel` / `ChatModel` 구현을 다른 제공자로 교체)

## 설정

```bash
cd kec-rag
cp .env.example .env
# .env에 OPENAI_API_KEY 입력
npm install
```

## 인덱싱 (학습)

파일마다 **출처 라벨**을 붙여 나중에 답변에서 인용합니다.

```bash
npm run ingest -- "C:/path/to/KEC.pdf" "KEC (출처명/개정년)"
npm run ingest -- "C:/path/to/cases.docx" "질의회신 사례집"
npm run ingest -- "C:/path/to/table.xlsx" "산업안전보건_표"
```

데이터는 `data/vector-store.json`에 누적됩니다.

## 대화 (CLI)

```bash
npm run chat
```

## 법적·운영 주의

- **저작권**: 법령·해설·사례집은 발행 기관의 이용 조건을 지켜야 합니다. 무단 복제·재배포 금지 구역이 많습니다.
- **효력**: 챗봇 답변은 **참고용**이며, 최종 판단은 공포 본문·행정 해석·현장 기준에 따릅니다. 시스템 프롬프트에도 “법률 자문 아님”을 넣었습니다.
- **품질**: 스캔 PDF는 OCR이 필요할 수 있습니다. 표·도면은 별도 처리(이미지 캡션, 구조화)가 필요할 수 있습니다.

## 다음 단계 (권장)

1. **OCR 파이프라인**: 스캔본 PDF용 (예: 클라우드 OCR 또는 `tesseract` 워크플로).
2. **메타데이터**: 조문 번호, 시행일, 문서 종류(KEC / 법 / 사례)를 청크에 태깅해 필터 검색.
3. **API**: Express/Fastify로 `POST /chat`, `POST /ingest` 노출 후 `todo-clean` 등 프론트와 연동.
4. **벡터 DB**: 문서량이 커지면 JSON 파일 저장소를 교체.
