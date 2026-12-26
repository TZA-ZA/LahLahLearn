# Real recordings for the tests

## bodies.bin.gz

It holds body points, no pictures: 33 points for each person in each picture, ten times a second, for ten falls and ten everyday scenes. They were read with the body model of this app from videos of the data set below. The people are grown-ups who act.

GMDCSA24: A Dataset for Human Fall Detection in Videos. Ekram Alam, Abu Sufian, Paramartha Dutta, Marco Leo and Ibrahim A. Hameed, Data in Brief, 2024. https://doi.org/10.5281/zenodo.12921216

The data set has the MIT License:

Copyright (c) 2024 Ekram Alam

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## heard.json.gz

What the sound model (YAMNet, see `public/hearing`) said for every second of the 2,000 clips in ESC-50, as three numbers from
0 to 100: crying, shouting, laughing. It holds numbers only, no sound. ESC-50 is by K. J. Piczak
(https://github.com/karolpiczak/ESC-50, CC BY-NC 3.0).

The limits in `src/features/calm/cry.ts` were chosen with more recordings, which are not kept here: 457 of babies crying at home
(donateacry-corpus), 727 short sounds that grown-ups make, 24 of them crying (Deeply Nonverbal Vocalization Dataset), breathing,
coughing and counting (Coswara), and the noise of kitchens, living rooms, washing machines, cafés and buses (MS-SNSD). Together
that is about nine hours without crying. None of the recordings is of an older child who cries.
