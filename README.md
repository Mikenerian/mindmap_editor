# OPML Mind Map Editor 🧠

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-18.2-61DAFB.svg?logo=react)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.2-646CFF.svg?logo=vite)](https://vitejs.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688.svg?logo=fastapi)](https://fastapi.tiangolo.com/)

直感的で洗練されたデザインを備えた、ローカル環境向けの OPML マインドマップエディタです。キャンバス上でのドラッグ＆ドロップ操作によるノードの自由な配置や、階層構造の簡単な構築をサポートします。

![Mind Map Editor Screenshot](./frontend/public/sample.png)

## ✨ 主な機能

- **リッチで直感的なUI**: グラスモーフィズムを取り入れた、モダンでダークテーマなキャンバスデザイン。
- **無制限の階層構造**: ノードから「＋」ボタンをクリックするだけで、子ノードや並列ノードを瞬時に追加可能。
- **OPMLファイルのローカル保存**: FastAPIバックエンドを利用し、標準的な `.opml` 形式で直接プロジェクトディレクトリ（`output/`）に保存・読み込みが可能。

## 🛠 技術スタック

**フロントエンド**
- [React 18](https://reactjs.org/)
- [Vite](https://vitejs.dev/)
- [React Flow (@xyflow/react)](https://reactflow.dev/) (キャンバスレンダリング)
- [fast-xml-parser](https://github.com/NaturalIntelligence/fast-xml-parser) (OPML パース)

**バックエンド**
- [Python 3](https://www.python.org/)
- [FastAPI](https://fastapi.tiangolo.com/) / Uvicorn

---

## 🚀 セットアップと起動方法

本プロジェクトはフロントエンドとバックエンドの2つのサーバーを同時に起動する必要があります。

### 前提条件
- Node.js (v18以降を推奨)
- Python (3.9以降を推奨)

### 1. バックエンドの起動

プロジェクトのルートディレクトリでターミナルを開き、以下のコマンドを実行します。

```bash
# 1. 仮想環境の作成
python3 -m venv venv

# 2. 仮想環境のアクティベート
# Mac/Linux の場合:
source venv/bin/activate
# Windows の場合:
venv\Scripts\activate

# 3. 依存ライブラリのインストール
pip install -r backend/requirements.txt

# 4. FastAPIサーバーの起動
uvicorn backend.main:app --reload --port 8000
```
*(バックエンドは `http://localhost:8000` で起動します)*

### 2. フロントエンドの起動

**新しいターミナルタブ** を開き、`frontend` ディレクトリへ移動して実行します。

```bash
# 1. フロントエンドのディレクトリへ移動
cd frontend

# 2. 依存パッケージのインストール
npm install

# 3. 開発サーバーの起動
npm run dev
```
*(フロントエンドは `http://localhost:5173` で起動します)*

---

## 💡 使い方

1. ブラウザで `http://localhost:5173` にアクセスします。
2. ノードのテキスト部分をクリックすると、内容を編集できます。
3. ノードをホバー（カーソルを乗せる）すると表示される右側の「＋」で **子ノード**、下部の「＋」で **並列ノード** を追加できます。
4. サイドバーメニューから、新しいマップの作成、Undo / Redo、OPML形式での保存や読み出しが行えます。

## 📁 プロジェクト構造

```text
mindmap_editor/
├── backend/          # FastAPI バックエンドサーバー
│   ├── main.py       # APIルーティングとファイル保存ロジック
│   └── requirements.txt
├── frontend/         # React + Vite フロントエンド
│   ├── src/
│   │   ├── App.jsx   # キャンバスおよびメインロジック
│   │   ├── index.css # UIデザイン・スタイル
│   │   └── utils/    # OPMLパーサー等のユーティリティ
│   └── package.json
├── output/           # 保存された .opml ファイルの出力先
└── README.md
```

## 🤝 コントリビュート

バグ報告や機能追加のプルリクエストは大歓迎です！
1. このリポジトリをフォークする
2. 新しい機能ブランチを作成する (`git checkout -b feature/amazing-feature`)
3. コミットする (`git commit -m 'Add some amazing feature'`)
4. ブランチをプッシュする (`git push origin feature/amazing-feature`)
5. プルリクエストを作成する

## 📄 ライセンス

このプロジェクトは **MIT ライセンス** のもとで公開されています。詳細は [LICENSE](./LICENSE) ファイルをご覧ください。
