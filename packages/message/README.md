# @snk/message

草を食べ残して言葉を出し、最後に体が別の文字になるヘビの svg を作ります。

1. ヘビが、言葉になるマス以外をすべて食べる
2. 残った言葉の周りを回る
3. 言葉も食べる
4. 活動した日の数だけ伸びた体が弾けて、最後の文字になる

| ファイル     | 食べ残す言葉 | 最後の文字                          |
| ------------ | ------------ | ----------------------------------- |
| `top.svg`    | I AM HERE    | KISHINOKAY                          |
| `bottom.svg` | I SEE YOU    | 本当に本当に ありがとうございました |

言葉や文字は [messages.ts](./messages.ts) で変えられます。

## Usage

```sh
GITHUB_TOKEN=xxx bun packages/message/generate.ts <github user name> <output directory>
```

## Credit

日本語のドット文字は [美咲フォント](https://littlelimit.net/misaki.htm)（Copyright(C) 2002-2019 Num Kadoma）の字形を使っています。
