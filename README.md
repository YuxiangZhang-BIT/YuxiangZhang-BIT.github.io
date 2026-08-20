# Yuxiang Zhang — Academic Homepage

Static academic homepage for Yuxiang Zhang, following the information architecture and publication presentation style of [Chenyang Liu's homepage](https://chen-yang-liu.github.io/).

The site uses plain HTML, CSS, and JavaScript. No build step or dependency installation is required.

## Preview locally

```bash
cd /home/yxzhang7/code/YuxiangZhang.github.io
python3 -m http.server 8000
```

Open <http://localhost:8000> in a browser.

## Publish on GitHub Pages

Create a public repository named `YuxiangZhang-BIT.github.io`, then run:

```bash
git add .
git commit -m "Build academic homepage"
git remote add origin git@github.com:YuxiangZhang-BIT/YuxiangZhang-BIT.github.io.git
git push -u origin main
```

The site will be published at <https://yuxiangzhang-bit.github.io/>.

## Project structure

- `index.html`: profile, news, publications, honors, and education
- `assets/css/style.css`: responsive AcademicPages-inspired layout
- `assets/js/main.js`: mobile navigation, author details, and UniTS video dialog
- `assets/images/`: locally hosted profile and publication images
- `assets/videos/`: locally hosted UniTS overview video
- `.github/workflows/google-scholar-citations.yml`: daily Google Scholar citation update
- `google_scholar_crawler/`: citation crawler used by the GitHub Actions workflow

After the first push, open the repository's **Actions** tab and run **Update Google Scholar citations** once. The homepage will then load the exact total from the generated `google-scholar-stats` branch and refresh it daily. The visible number in `index.html` is only a fallback for the first load or a temporary crawler failure.

The source CV is intentionally not included. `.gitignore` excludes all PDF files as an additional safeguard.
