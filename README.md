# nazmus-mahdi.github.io

Personal website of Nazmus Sakib Mahdi, Water Resources Engineering (WRE) student at BUET, Dhaka: https://nazmus-mahdi.github.io

Plain HTML and CSS. There is no build step: every push to `main` is live after a minute or two.

Later visits open at once from a copy in the visitor's own browser (`sw.js`), and the copy renews itself in the background. If you still see the old version after an update, reload the page once. The CV is never taken from the copy.

## How to update it

- **Text:** edit `index.html`. The page starts at `<body>`. Change the date in the footer, in `sitemap.xml` and in `dateModified` near the top of `index.html`.
- **Colours and layout:** the styles are in the first `<style>` block of `index.html`. The second block holds the letters and the small portrait preview that make the first screen show at once. Leave its long lines, and the short script after it, exactly as they are.
- **CV:** replace `assets/Nazmus-Sakib-Mahdi-CV.pdf` and keep the file name. The two preview pictures are `assets/img/cv1-*.webp` and `cv2-*.webp`.
- **Certificate:** save the picture in three widths (440, 880 and 2000 pixels) in `assets/img`, then copy one `<li>` block in the Certificates list and change the file name and text. `width` and `height` are the size of the 2000 pixel picture.
- **Profiles:** the same five links stand in three places: under the name, in the footer, and in `sameAs` near the top of `index.html`.
