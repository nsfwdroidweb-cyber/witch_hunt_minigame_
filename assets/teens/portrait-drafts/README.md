# Portrait face drafts (review only)

Captured from **seat 4 (N cushion, facing S)** day sprites.

Review sheet: [`portrait-review-sheet.png`](./portrait-review-sheet.png)

Per-teen crop inspection (source bbox + crop rect): [`inspection/`](./inspection/)

| Teen | Name | Draft | Edge light px | Edge grey px |
| --- | --- | --- | ---: | ---: |
| T01 | Marcus | [`t01_face_draft.png`](./t01_face_draft.png) | 4 | 14 |
| T02 | Courtney | [`t02_face_draft.png`](./t02_face_draft.png) | 0 | 0 |
| T03 | Brian | [`t03_face_draft.png`](./t03_face_draft.png) | 14 | 20 |
| T04 | Keisha | [`t04_face_draft.png`](./t04_face_draft.png) | 9 | 17 |
| T05 | Priya | [`t05_face_draft.png`](./t05_face_draft.png) | 0 | 13 |
| T06 | Brett | [`t06_face_draft.png`](./t06_face_draft.png) | 0 | 12 |
| T07 | Marissa | [`t07_face_draft.png`](./t07_face_draft.png) | 69 | 0 |
| T08 | Miguel | [`t08_face_draft.png`](./t08_face_draft.png) | 0 | 15 |
| T09 | Aisha | [`t09_face_draft.png`](./t09_face_draft.png) | 0 | 0 |
| T10 | David | [`t10_face_draft.png`](./t10_face_draft.png) | 0 | 45 |
| T11 | Stephanie | [`t11_face_draft.png`](./t11_face_draft.png) | 18 | 0 |
| T12 | Derek | [`t12_face_draft.png`](./t12_face_draft.png) | 0 | 53 |

**Corrected crops (v1):** T02 Courtney, T03 Brian, T07 Marissa, T09 Aisha, T11 Stephanie — skin-centered window + scale boost.

```bash
python3 assets/pipeline/extract_portrait_faces.py
```
