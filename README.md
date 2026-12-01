# outbreak.info H5N1 dashboard

Vue 3 + Vite site for H5N1 genomic surveillance. Data comes from a [Muninn](https://github.com/outbreak-info/muninn)
API through the [`outbreak-info-api`](https://github.com/outbreak-info/js-outbreak-api) client, and charts come from the
[`outbreakInfo`](https://github.com/outbreak-info/js-outbreak) component library.

## Setup

The component library is used from a sibling checkout:

```bash
git clone https://github.com/outbreak-info/js-outbreak.git

cd js-outbreak
npm install
npm run build
npm link

cd ../outbreak-info-h5n1
npm install
npm link outbreakInfo   # after npm install, which removes the link
```

## Configure the API

Set `VITE_API_BASE_URL` to the Muninn server root, e.g. in `.env.development.local` (git-ignored):

```bash
VITE_API_BASE_URL="http://<muninn-host>:<port>"
```

Leave off `/v1`: the client adds it, so a URL ending in `/v1` requests `/v1/v1/...` and gets a 404.

## Run

```bash
npm run dev     # development server
npm run build   # production build in dist/
```
