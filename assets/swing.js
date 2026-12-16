/*! A Golfing Experience — animation de marque « le swing » (v2)
 *  Le monogramme du logo, redessiné en vectoriel, fait un vrai swing et envoie la balle,
 *  qui retombe en point sur le « i » de GOLFING.
 *  API : AGESwing.mount(container, opts) -> { tl, el, destroy() }
 *        AGESwing.scroll(container, opts) -> { tl, el, st, destroy() }
 *  opts : { color:'#fff', ball:'#fff', text:true, loop:false, onImpact:fn, onDone:fn, base:'' }
 *  Dépend de GSAP 3 (window.gsap). ScrollTrigger facultatif pour scroll().
 */
(function (w) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var DATA = {"body":"M24.70,1.75C24.69,1.88 24.58,2.21 24.61,2.50C24.65,2.79 24.82,3.17 24.92,3.50C25.01,3.83 25.13,4.17 25.18,4.50C25.22,4.83 25.25,5.17 25.17,5.50C25.10,5.83 24.87,6.17 24.73,6.50C24.60,6.83 24.34,7.17 24.38,7.50C24.42,7.83 24.74,8.17 24.99,8.50C25.24,8.83 25.61,9.17 25.87,9.50C26.14,9.83 26.38,10.17 26.58,10.50C26.78,10.83 26.95,11.17 27.05,11.50C27.16,11.83 27.14,12.17 27.22,12.50C27.30,12.83 27.42,13.17 27.52,13.50C27.63,13.83 27.78,14.17 27.85,14.50C27.92,14.83 27.93,15.17 27.94,15.50C27.96,15.83 27.96,16.17 27.96,16.50C27.96,16.83 27.97,17.17 27.95,17.50C27.94,17.83 27.91,18.17 27.88,18.50C27.85,18.83 27.81,19.17 27.76,19.50C27.72,19.83 27.66,20.17 27.61,20.50C27.56,20.83 27.52,21.17 27.46,21.50C27.41,21.83 27.34,22.17 27.27,22.50C27.20,22.83 27.12,23.17 27.04,23.50C26.96,23.83 26.87,24.17 26.77,24.50C26.67,24.83 26.56,25.17 26.44,25.50C26.33,25.83 26.21,26.17 26.10,26.50C26.00,26.83 25.91,27.17 25.80,27.50C25.68,27.83 25.54,28.17 25.41,28.50C25.28,28.83 25.13,29.17 24.99,29.50C24.86,29.83 24.74,30.17 24.60,30.50C24.46,30.83 24.31,31.17 24.16,31.50C24.00,31.83 23.83,32.17 23.65,32.50C23.48,32.83 23.31,33.17 23.13,33.50C22.94,33.83 22.74,34.17 22.55,34.50C22.36,34.83 22.19,35.17 22.00,35.50C21.80,35.83 21.59,36.17 21.38,36.50C21.17,36.83 20.96,37.17 20.75,37.50C20.54,37.83 20.34,38.17 20.12,38.50C19.90,38.83 19.66,39.17 19.43,39.50C19.20,39.83 18.99,40.17 18.75,40.50C18.51,40.83 18.25,41.17 17.99,41.50C17.73,41.83 17.42,42.17 17.20,42.50C16.99,42.83 16.61,43.50 16.70,43.50C16.79,43.50 17.40,42.83 17.74,42.50C18.08,42.17 18.41,41.83 18.73,41.50C19.06,41.17 19.39,40.83 19.69,40.50C19.99,40.17 20.24,39.83 20.52,39.50C20.80,39.17 21.09,38.83 21.36,38.50C21.63,38.17 21.88,37.83 22.13,37.50C22.39,37.17 22.65,36.83 22.90,36.50C23.15,36.17 23.39,35.83 23.64,35.50C23.88,35.17 24.13,34.83 24.36,34.50C24.58,34.17 24.78,33.83 25.00,33.50C25.21,33.17 25.43,32.83 25.64,32.50C25.86,32.17 26.08,31.83 26.28,31.50C26.49,31.17 26.68,30.83 26.87,30.50C27.05,30.17 27.22,29.83 27.40,29.50C27.58,29.17 27.76,28.83 27.94,28.50C28.12,28.17 28.31,27.83 28.48,27.50C28.65,27.17 28.80,26.83 28.97,26.50C29.13,26.17 29.32,25.83 29.49,25.50C29.67,25.17 29.88,24.83 30.02,24.50C30.15,24.17 30.21,23.83 30.31,23.50C30.41,23.17 30.51,22.83 30.63,22.50C30.76,22.17 30.94,21.83 31.07,21.50C31.20,21.17 31.31,20.83 31.42,20.50C31.52,20.17 31.64,19.83 31.72,19.50C31.81,19.17 31.87,18.83 31.94,18.50C32.00,18.17 32.05,17.83 32.11,17.50C32.18,17.17 32.26,16.83 32.32,16.50C32.38,16.17 32.43,15.83 32.46,15.50C32.50,15.17 32.51,14.83 32.52,14.50C32.54,14.17 32.53,13.83 32.53,13.50C32.53,13.17 32.53,12.83 32.54,12.50C32.54,12.17 32.57,11.83 32.57,11.50C32.58,11.17 32.63,10.83 32.57,10.50C32.52,10.17 32.39,9.83 32.27,9.50C32.14,9.17 31.98,8.83 31.84,8.50C31.69,8.17 31.57,7.83 31.41,7.50C31.24,7.17 31.06,6.83 30.86,6.50C30.65,6.17 30.44,5.83 30.18,5.50C29.92,5.17 29.62,4.83 29.28,4.50C28.94,4.17 28.56,3.83 28.14,3.50C27.71,3.17 27.30,2.79 26.73,2.50C26.16,2.21 25.04,1.88 24.70,1.75Z","back":"M33.60,17.00C33.57,17.08 33.49,17.25 33.43,17.50C33.37,17.75 33.30,18.17 33.22,18.50C33.14,18.83 33.08,19.17 32.97,19.50C32.86,19.83 32.70,20.17 32.57,20.50C32.44,20.83 32.31,21.17 32.16,21.50C32.02,21.83 31.83,22.17 31.70,22.50C31.56,22.83 31.46,23.17 31.35,23.50C31.23,23.83 31.14,24.17 31.01,24.50C30.89,24.83 30.68,25.17 30.60,25.50C30.52,25.83 30.53,26.17 30.54,26.50C30.55,26.83 30.62,27.17 30.66,27.50C30.69,27.83 30.74,28.17 30.76,28.50C30.79,28.83 30.81,29.17 30.82,29.50C30.83,29.83 30.83,30.17 30.82,30.50C30.82,30.83 30.80,31.17 30.79,31.50C30.78,31.83 30.77,32.17 30.75,32.50C30.73,32.83 30.70,33.17 30.67,33.50C30.65,33.83 30.63,34.17 30.60,34.50C30.57,34.83 30.52,35.17 30.48,35.50C30.44,35.83 30.41,36.17 30.38,36.50C30.34,36.83 30.30,37.17 30.27,37.50C30.23,37.83 30.21,38.17 30.17,38.50C30.12,38.83 30.08,39.17 30.02,39.50C29.96,39.83 29.88,40.17 29.80,40.50C29.73,40.83 29.64,41.17 29.57,41.50C29.49,41.83 29.38,42.15 29.34,42.50C29.29,42.85 29.25,43.60 29.30,43.60C29.35,43.60 29.54,42.85 29.66,42.50C29.78,42.15 29.90,41.83 30.02,41.50C30.14,41.17 30.26,40.83 30.38,40.50C30.51,40.17 30.65,39.83 30.77,39.50C30.90,39.17 31.02,38.83 31.13,38.50C31.24,38.17 31.33,37.83 31.42,37.50C31.51,37.17 31.59,36.83 31.68,36.50C31.77,36.17 31.87,35.83 31.96,35.50C32.06,35.17 32.16,34.83 32.25,34.50C32.33,34.17 32.40,33.83 32.47,33.50C32.54,33.17 32.60,32.83 32.67,32.50C32.74,32.17 32.81,31.83 32.88,31.50C32.94,31.17 33.00,30.83 33.06,30.50C33.12,30.17 33.18,29.83 33.24,29.50C33.30,29.17 33.35,28.83 33.41,28.50C33.47,28.17 33.54,27.83 33.59,27.50C33.64,27.17 33.67,26.83 33.71,26.50C33.75,26.17 33.79,25.83 33.83,25.50C33.86,25.17 33.90,24.83 33.93,24.50C33.95,24.17 33.96,23.83 33.98,23.50C33.99,23.17 34.01,22.83 34.01,22.50C34.02,22.17 34.01,21.83 34.00,21.50C34.00,21.17 33.97,20.83 33.96,20.50C33.94,20.17 33.95,19.83 33.92,19.50C33.89,19.17 33.84,18.83 33.78,18.50C33.72,18.17 33.60,17.75 33.57,17.50C33.54,17.25 33.60,17.08 33.60,17.00Z","swoosh":"M33.00,9.85C33.05,9.77 33.01,9.50 33.28,9.37C33.56,9.25 34.26,9.19 34.66,9.09C35.07,8.99 35.34,8.90 35.71,8.79C36.08,8.67 36.50,8.53 36.91,8.40C37.31,8.27 37.71,8.14 38.12,8.01C38.53,7.88 38.95,7.74 39.37,7.61C39.80,7.47 40.23,7.33 40.67,7.20C41.12,7.07 41.57,6.94 42.04,6.82C42.50,6.69 42.98,6.57 43.47,6.45C43.97,6.33 44.47,6.20 45.00,6.08C45.52,5.96 46.07,5.84 46.63,5.73C47.18,5.62 47.76,5.52 48.35,5.43C48.95,5.34 49.56,5.27 50.20,5.19C50.84,5.11 51.51,5.04 52.20,4.97C52.89,4.91 53.62,4.84 54.36,4.81C55.10,4.77 55.87,4.76 56.65,4.78C57.44,4.80 58.25,4.83 59.07,4.91C59.89,4.99 60.74,5.09 61.57,5.25C62.40,5.42 63.25,5.61 64.05,5.89C64.84,6.16 65.64,6.49 66.34,6.90C67.05,7.31 67.72,7.79 68.28,8.35C68.83,8.90 69.31,9.53 69.67,10.21C70.02,10.89 70.26,11.66 70.39,12.43C70.51,13.21 70.51,14.05 70.42,14.87C70.33,15.69 70.12,16.55 69.85,17.37C69.58,18.19 69.20,19.02 68.82,19.80C68.44,20.58 67.99,21.34 67.57,22.06C67.15,22.77 66.69,23.45 66.29,24.10C65.90,24.75 65.58,25.37 65.20,25.96C64.81,26.55 64.46,27.11 63.98,27.62C63.50,28.14 62.92,28.62 62.32,29.06C61.72,29.50 60.98,29.89 60.39,30.26C59.79,30.64 59.24,30.99 58.74,31.32C58.24,31.66 57.81,31.98 57.39,32.29C56.96,32.60 56.58,32.89 56.19,33.18C55.81,33.46 55.44,33.73 55.08,33.99C54.72,34.25 54.37,34.50 54.02,34.73C53.67,34.97 53.32,35.19 52.97,35.40C52.63,35.62 52.30,35.82 51.97,36.03C51.65,36.23 51.33,36.43 51.02,36.62C50.70,36.82 50.40,37.01 50.09,37.19C49.78,37.37 49.47,37.55 49.16,37.72C48.86,37.90 48.56,38.07 48.26,38.24C47.96,38.41 47.66,38.57 47.35,38.74C47.05,38.90 46.75,39.06 46.44,39.22C46.14,39.38 45.84,39.54 45.53,39.70C45.22,39.86 44.92,40.02 44.60,40.18C44.29,40.35 43.97,40.51 43.65,40.67C43.32,40.83 42.99,41.00 42.66,41.16C42.32,41.32 41.98,41.47 41.63,41.63C41.27,41.79 40.91,41.94 40.54,42.10C40.17,42.27 39.79,42.43 39.39,42.60C39.00,42.78 38.59,42.95 38.17,43.13C37.74,43.30 37.31,43.48 36.85,43.66C36.39,43.83 35.93,44.01 35.42,44.18C34.92,44.35 34.32,44.51 33.83,44.69C33.34,44.88 33.01,45.10 32.46,45.30C31.90,45.50 31.16,45.69 30.50,45.88C29.84,46.08 29.17,46.28 28.50,46.47C27.83,46.65 27.17,46.83 26.50,46.99C25.83,47.15 25.17,47.29 24.50,47.43C23.83,47.57 23.17,47.70 22.50,47.82C21.83,47.94 21.17,48.06 20.50,48.16C19.83,48.26 19.17,48.35 18.50,48.42C17.83,48.49 17.17,48.54 16.50,48.58C15.83,48.62 15.17,48.65 14.50,48.66C13.83,48.67 13.17,48.67 12.50,48.65C11.83,48.63 11.17,48.59 10.50,48.53C9.83,48.46 9.17,48.37 8.50,48.24C7.83,48.12 7.17,47.97 6.50,47.76C5.83,47.55 5.13,47.30 4.50,47.00C3.87,46.70 3.42,46.50 2.75,45.98C2.08,45.46 1.06,44.45 0.50,43.89C-0.06,43.32 -0.60,42.74 -0.60,42.60C-0.60,42.46 -0.06,42.66 0.50,43.02C1.06,43.39 2.08,44.36 2.75,44.81C3.42,45.26 3.87,45.44 4.50,45.70C5.13,45.96 5.83,46.20 6.50,46.37C7.17,46.55 7.83,46.67 8.50,46.77C9.17,46.87 9.83,46.93 10.50,46.97C11.17,47.00 11.83,47.01 12.50,47.01C13.17,47.01 13.83,46.99 14.50,46.95C15.17,46.92 15.83,46.86 16.50,46.79C17.17,46.72 17.83,46.64 18.50,46.54C19.17,46.44 19.83,46.32 20.50,46.19C21.17,46.07 21.83,45.94 22.50,45.79C23.17,45.64 23.83,45.48 24.50,45.31C25.17,45.13 25.83,44.95 26.50,44.75C27.17,44.56 27.83,44.33 28.50,44.13C29.17,43.94 29.84,43.77 30.50,43.56C31.16,43.36 31.77,43.13 32.46,42.90C33.15,42.67 34.04,42.42 34.65,42.16C35.27,41.90 35.68,41.57 36.13,41.33C36.59,41.09 36.98,40.90 37.37,40.71C37.76,40.52 38.12,40.36 38.48,40.20C38.83,40.03 39.17,39.86 39.49,39.70C39.82,39.54 40.14,39.38 40.44,39.23C40.75,39.08 41.04,38.93 41.33,38.79C41.61,38.64 41.89,38.49 42.16,38.35C42.43,38.20 42.70,38.05 42.96,37.91C43.22,37.76 43.47,37.63 43.73,37.49C43.98,37.36 44.23,37.23 44.47,37.09C44.72,36.95 44.96,36.81 45.20,36.66C45.44,36.52 45.67,36.37 45.90,36.23C46.14,36.08 46.37,35.94 46.60,35.79C46.84,35.64 47.07,35.49 47.30,35.34C47.54,35.19 47.76,35.03 48.00,34.87C48.23,34.71 48.47,34.56 48.71,34.40C48.95,34.24 49.20,34.07 49.44,33.91C49.69,33.74 49.95,33.57 50.21,33.39C50.46,33.21 50.71,33.02 50.97,32.83C51.23,32.64 51.50,32.44 51.77,32.23C52.05,32.02 52.33,31.81 52.62,31.58C52.91,31.36 53.19,31.12 53.50,30.88C53.81,30.63 54.10,30.37 54.47,30.10C54.84,29.83 55.26,29.56 55.71,29.27C56.16,28.97 56.73,28.67 57.17,28.33C57.62,27.99 58.04,27.63 58.38,27.23C58.73,26.84 58.96,26.41 59.24,25.96C59.52,25.51 59.74,25.04 60.03,24.54C60.33,24.04 60.68,23.53 61.01,22.98C61.33,22.43 61.68,21.85 62.00,21.25C62.31,20.65 62.64,20.01 62.88,19.37C63.13,18.72 63.35,18.05 63.49,17.39C63.62,16.73 63.72,16.05 63.72,15.40C63.72,14.75 63.65,14.10 63.50,13.49C63.34,12.89 63.09,12.31 62.78,11.78C62.47,11.25 62.07,10.76 61.63,10.33C61.18,9.89 60.67,9.51 60.12,9.18C59.58,8.85 58.98,8.58 58.37,8.34C57.77,8.10 57.14,7.91 56.51,7.75C55.89,7.59 55.26,7.46 54.64,7.36C54.02,7.26 53.40,7.19 52.79,7.14C52.18,7.10 51.57,7.08 50.99,7.07C50.40,7.06 49.84,7.06 49.28,7.08C48.72,7.09 48.18,7.12 47.65,7.16C47.12,7.21 46.61,7.28 46.10,7.34C45.60,7.41 45.11,7.49 44.63,7.56C44.15,7.63 43.69,7.70 43.24,7.78C42.79,7.85 42.35,7.92 41.91,8.00C41.48,8.08 41.06,8.17 40.64,8.25C40.22,8.34 39.81,8.43 39.40,8.52C39.00,8.62 38.60,8.73 38.21,8.83C37.81,8.94 37.43,9.06 37.04,9.17C36.65,9.28 36.25,9.39 35.88,9.49C35.52,9.58 35.26,9.64 34.87,9.72C34.48,9.81 33.85,9.98 33.54,10.01C33.23,10.03 33.09,9.88 33.00,9.85Z","club":"M22.75,0.00C22.37,0.08 21.04,0.25 20.47,0.50C19.90,0.75 19.59,1.17 19.31,1.50C19.04,1.83 18.95,2.17 18.79,2.50C18.64,2.83 18.51,3.17 18.37,3.50C18.24,3.83 18.13,4.17 17.97,4.50C17.81,4.83 17.60,5.17 17.42,5.50C17.24,5.83 17.04,6.17 16.89,6.50C16.73,6.83 16.63,7.17 16.51,7.50C16.39,7.83 16.29,8.17 16.16,8.50C16.04,8.83 15.90,9.17 15.76,9.50C15.62,9.83 15.46,10.17 15.33,10.50C15.21,10.83 15.11,11.17 15.01,11.50C14.91,11.83 14.83,12.17 14.73,12.50C14.63,12.83 14.52,13.17 14.43,13.50C14.34,13.83 14.26,14.17 14.20,14.50C14.15,14.83 14.07,15.20 14.09,15.50C14.11,15.80 14.25,16.30 14.35,16.30C14.45,16.30 14.64,15.80 14.71,15.50C14.78,15.20 14.74,14.83 14.79,14.50C14.84,14.17 14.92,13.83 15.01,13.50C15.10,13.17 15.22,12.83 15.32,12.50C15.41,12.17 15.50,11.83 15.61,11.50C15.72,11.17 15.82,10.83 15.96,10.50C16.09,10.17 16.26,9.83 16.41,9.50C16.56,9.17 16.70,8.83 16.85,8.50C17.00,8.17 17.16,7.83 17.32,7.50C17.48,7.17 17.59,6.83 17.82,6.50C18.05,6.17 18.32,5.83 18.68,5.50C19.04,5.17 19.66,4.83 19.96,4.50C20.26,4.17 20.36,3.83 20.50,3.50C20.63,3.17 20.61,2.83 20.77,2.50C20.93,2.17 21.13,1.83 21.48,1.50C21.83,1.17 22.66,0.75 22.87,0.50C23.08,0.25 22.77,0.08 22.75,0.00Z","head":"M13.4,16C14.2,15.55 16,15.75 16.7,16.35C17,16.7 16.4,17.25 15.3,17.2C14.3,17.15 13.3,16.95 13.2,16.5C13.15,16.3 13.25,16.1 13.4,16Z","swcRev":"M-0.60,42.60C-0.42,42.74 -0.18,42.91 0.50,43.45C1.18,43.99 2.50,45.23 3.50,45.83C4.50,46.43 5.50,46.77 6.50,47.07C7.50,47.37 8.50,47.52 9.50,47.65C10.50,47.78 11.50,47.81 12.50,47.83C13.50,47.85 14.50,47.82 15.50,47.76C16.50,47.70 17.50,47.61 18.50,47.48C19.50,47.35 20.50,47.19 21.50,47.00C22.50,46.81 23.50,46.60 24.50,46.37C25.50,46.13 26.50,45.87 27.50,45.59C28.50,45.32 29.52,45.02 30.50,44.72C31.48,44.42 32.50,44.10 33.38,43.77C34.26,43.44 35.05,43.07 35.78,42.76C36.51,42.45 37.12,42.19 37.73,41.92C38.34,41.65 38.90,41.40 39.44,41.15C39.98,40.90 40.50,40.67 40.99,40.44C41.48,40.21 41.95,39.98 42.41,39.75C42.87,39.52 43.31,39.29 43.74,39.06C44.17,38.83 44.59,38.62 45.00,38.39C45.41,38.16 45.82,37.94 46.23,37.71C46.63,37.48 47.03,37.25 47.43,37.01C47.83,36.77 48.23,36.53 48.64,36.28C49.05,36.03 49.45,35.77 49.87,35.51C50.29,35.24 50.71,34.98 51.15,34.69C51.59,34.40 52.03,34.10 52.49,33.78C52.95,33.46 53.42,33.12 53.91,32.75C54.40,32.38 54.88,32.00 55.44,31.58C56.00,31.16 56.56,30.73 57.28,30.25C58.00,29.77 59.01,29.29 59.75,28.70C60.49,28.11 61.17,27.45 61.74,26.72C62.31,25.99 62.64,25.18 63.16,24.32C63.68,23.46 64.31,22.53 64.85,21.54C65.38,20.55 66.00,19.46 66.37,18.37C66.74,17.28 67.03,16.10 67.07,15.01C67.10,13.92 66.96,12.80 66.58,11.85C66.20,10.90 65.56,10.01 64.81,9.29C64.06,8.57 63.08,7.99 62.09,7.53C61.10,7.07 59.96,6.78 58.88,6.54C57.80,6.30 56.69,6.16 55.64,6.07C54.59,5.98 53.55,5.98 52.57,5.99C51.59,6.00 50.64,6.06 49.74,6.13C48.84,6.20 47.99,6.29 47.17,6.41C46.35,6.53 45.57,6.68 44.82,6.82C44.07,6.96 43.35,7.11 42.66,7.26C41.97,7.41 41.31,7.57 40.66,7.73C40.01,7.89 39.39,8.06 38.77,8.24C38.16,8.42 37.56,8.61 36.97,8.79C36.38,8.96 35.80,9.14 35.21,9.29C34.62,9.44 33.78,9.60 33.41,9.69C33.04,9.78 33.07,9.82 33.00,9.85","swImp":0.2373};

  /* Textes « A GOLFING / EXPERIENCE » : DIN léger, recomposé en traits (unités du logo 202×50). */
  var T1 = [
    'M85.27,25L91.3,8.6L97.18,25', 'M86.9,20H95.6',                                   // A
    'M113.45,11.1C112.8,9.75 111.1,9.05 108.7,9.05A4.6,4.55 0 0 0 104.1,13.6V18.9A4.6,4.55 0 0 0 108.7,23.45A4.6,4.55 0 0 0 113.3,18.9V16.6H108.1', // G
    'M117.4,13.65A4.75,4.6 0 0 1 126.9,13.65V18.85A4.75,4.6 0 0 1 117.4,18.85Z',      // O
    'M131.44,7V23.5H140.45',                                                          // L
    'M152.9,9.05H143.22V26', 'M143.22,16.46H152.2',                                  // F
    'M155.07,7V26',                                                                  // I (le point = la balle)
    'M160.3,26V9.05L170.5,23.45V7',                                                   // N
    'M184.55,11.1C183.9,9.75 182.2,9.05 179.8,9.05A4.6,4.55 0 0 0 175.2,13.6V18.9A4.6,4.55 0 0 0 179.8,23.45A4.6,4.55 0 0 0 184.4,18.9V16.65H179.2' // G
  ];
  var T2 = [
    'M95.05,27.95H85.55V42.5H95.15', 'M85.55,35.07H94.2',                               // E
    'M96.32,27L106.26,43.9', 'M105.62,27L95.61,43.9',                                 // X
    'M109.21,44V27.95H114.3A3.99,3.99 0 0 1 114.3,35.93H109.21',                      // P
    'M131.62,27.95H122.12V42.5H131.72', 'M122.12,35.07H130.77',                       // E
    'M134.66,44V27.95H139.9A3.75,3.72 0 0 1 139.9,35.4H134.66', 'M140.09,35.4L144.1,43.6', // R
    'M148.29,26V44',                                                                  // I
    'M162.87,27.95H153.37V42.5H162.97', 'M153.37,35.07H162.02',                       // E
    'M165.79,45V27.95L176,42.5V26',                                                   // N
    'M189.2,30C188.4,28.6 187.1,27.95 185.35,27.95A4.75,4.6 0 0 0 180.6,32.55V37.9A4.75,4.6 0 0 0 185.35,42.5C187.1,42.5 188.5,41.85 189.3,40.4', // C
    'M202.76,27.95H193.26V42.5H202.86', 'M193.26,35.07H201.91'                        // E
  ];

  /* Repères de la pose du logo (unités du logo) */
  var G0 = [21.7, 0.45];          // mains / grip dans la pose finale
  var HD0 = [14.95, 16.45];       // tête de club dans la pose finale
  var S0 = [25.4, 4.6];           // pivot des épaules
  var ARM = [25.25, 1.8];         // attache des bras sur le buste
  var FEET = 43.5;                // ligne des pieds (pivot de la torsion)
  var BALL = [26.6, 42.1], BR = 1.75;
  var DOT = [155.07, 4.0], DR = 1.95;   // point du « i »
  var CLUBLEN = Math.hypot(HD0[0] - G0[0], HD0[1] - G0[1]);
  var PH0 = Math.atan2(HD0[1] - G0[1], HD0[0] - G0[0]) * 180 / Math.PI;           // angle du club dans le logo
  var BETA0 = Math.atan2(-(HD0[0] - G0[0]), HD0[1] - G0[1]) * 180 / Math.PI;      // +y -> axe du club
  var HA0 = Math.atan2(G0[1] - S0[1], G0[0] - S0[0]) * 180 / Math.PI;             // angle des mains (logo)
  var HR0 = Math.hypot(G0[0] - S0[0], G0[1] - S0[1]);

  /* Chronologie (secondes) */
  var T = { IN: 0, BS: 0.42, TOP: 1.12, DS: 1.27, IMP: 1.5, FIN: 2.12, SET: 2.5, LAND: 2.42, TXT: 1.95, END: 2.95 };

  /* Poses clés : ah = angle des mains autour des épaules, r = longueur des bras,
     ph = angle du club, s = longueur du club (raccourci de perspective), k = torsion du buste */
  var ADDR = { ah: 92, r: 11.2, ph: 93.5, s: 1.56, k: 3.2 };
  var TOP = { ah: 203, r: 8.2, ph: 368, s: 1.22, k: 5.5 };
  var TOP2 = { ah: 207, r: 8.1, ph: 376, s: 1.2, k: 5.2 };
  var IMPC = { ah: 87, r: 11.4, ph: 95, s: 1.6, k: -2.2 };
  var OVER = { ah: HA0 - 5, r: HR0, ph: PH0 - 360 - 5, s: 1.0, k: 0.4 };
  var FINAL = { ah: HA0, r: HR0, ph: PH0 - 360, s: 1.0, k: 0 };

  function E(n) { return w.gsap ? w.gsap.parseEase(n) : function (p) { return p; }; }
  var ez = {};
  function ease(n) { return ez[n] || (ez[n] = E(n)); }
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function seg(t, t0, t1) { return cl((t - t0) / (t1 - t0)); }
  var KEYS = ['ah', 'r', 'ph', 's', 'k'];
  function mix(A, B, p, eases) {
    var o = {};
    for (var i = 0; i < KEYS.length; i++) { var k = KEYS[i]; o[k] = lerp(A[k], B[k], ease(eases[k] || eases._)(p)); }
    return o;
  }
  /* État du swing à l'instant t (analytique : la timeline peut être scrubée dans les deux sens) */
  function pose(t) {
    if (t <= T.BS) return ADDR;
    if (t <= T.TOP) return mix(ADDR, TOP, seg(t, T.BS, T.TOP), { _: 'power2.inOut', ph: 'power2.inOut', s: 'sine.inOut' });
    if (t <= T.DS) return mix(TOP, TOP2, seg(t, T.TOP, T.DS), { _: 'sine.out' });
    if (t <= T.IMP) return mix(TOP2, IMPC, seg(t, T.DS, T.IMP), { _: 'power2.in', ph: 'power4.in', s: 'power3.in', k: 'power1.inOut' });
    if (t <= T.FIN) return mix(IMPC, OVER, seg(t, T.IMP, T.FIN), { _: 'power3.out', ph: 'power2.out', ah: 'power2.out', s: 'power2.out' });
    if (t <= T.SET) return mix(OVER, FINAL, seg(t, T.FIN, T.SET), { _: 'sine.inOut' });
    return FINAL;
  }
  function skx(p, k) { return [p[0] - (p[1] - FEET) * Math.tan(k * Math.PI / 180), p[1]]; }
  function geom(t) {
    var P = pose(t), sh = skx(S0, P.k), a = P.ah * Math.PI / 180, f = P.ph * Math.PI / 180;
    var H = [sh[0] + P.r * Math.cos(a), sh[1] + P.r * Math.sin(a)];
    var L = CLUBLEN * P.s;
    return { P: P, H: H, C: [H[0] + L * Math.cos(f), H[1] + L * Math.sin(f)], A: skx(ARM, P.k) };
  }

  /* Vol de balle */
  function flight(u, text) {
    var x1 = text ? DOT[0] : 128, y1 = text ? DOT[1] : -34, h = text ? 40 : 30;
    var ux = ease('power1.out')(u);
    var x = lerp(BALL[0], x1, ux);
    var y = lerp(BALL[1], y1, u) - 4 * h * u * (1 - u);
    var r = text ? lerp(BR, DR, u) - 0.95 * Math.sin(Math.PI * u) : lerp(BR, 0.45, u);
    return [x, y, Math.max(0.2, r)];
  }

  function mk(n, a, p) {
    var e = document.createElementNS(NS, n);
    for (var k in a) if (a[k] != null) e.setAttribute(k, a[k]);
    if (p) p.appendChild(e);
    return e;
  }
  function f2(n) { return Math.round(n * 100) / 100; }
  var uidc = 0;

  function mount(container, opts) {
    opts = opts || {};
    var col = opts.color || '#fff', bc = opts.ball || col, text = opts.text !== false;
    var gsap = w.gsap;
    var id = 'ages' + (++uidc) + Math.random().toString(36).slice(2, 6);
    var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var vb = text ? '-1 -1 204 52' : '-1 -1 72 52';
    var svg = mk('svg', { viewBox: vb, preserveAspectRatio: 'xMidYMid meet', 'class': 'age-swing' + (text ? '' : ' age-swing--mono'), role: 'img', 'aria-label': 'A Golfing Experience', focusable: 'false' });
    svg.style.cssText = 'display:block;width:100%;height:100%;overflow:visible;pointer-events:none';
    var defs = mk('defs', {}, svg);
    // masque de révélation du grand arc (dessiné le long de sa ligne médiane, de la queue vers la pointe)
    var m1 = mk('mask', { id: id + 'm', maskUnits: 'userSpaceOnUse', x: -20, y: -20, width: 120, height: 90 }, defs);
    var swc = mk('path', { d: DATA.swcRev, fill: 'none', stroke: '#fff', 'stroke-width': 9.5, 'stroke-linecap': 'round' }, m1);
    // masque du texte (balayage doux de gauche à droite)
    var lg = mk('linearGradient', { id: id + 'g', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
    mk('stop', { offset: 0, 'stop-color': '#fff' }, lg); mk('stop', { offset: 0.86, 'stop-color': '#fff' }, lg); mk('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, lg);
    var m2 = mk('mask', { id: id + 't', maskUnits: 'userSpaceOnUse', x: 70, y: -5, width: 150, height: 60 }, defs);
    var tr1 = mk('rect', { x: 0, y: 6, width: 140, height: 19.5, fill: 'url(#' + id + 'g)' }, m2);
    var tr2 = mk('rect', { x: 0, y: 25.5, width: 140, height: 19.5, fill: 'url(#' + id + 'g)' }, m2);
    var cp = mk('clipPath', { id: id + 'c' }, defs);
    mk('rect', { x: 80, y: 8.22, width: 130, height: 16.13 }, cp);
    mk('rect', { x: 80, y: 27.17, width: 130, height: 16.13 }, cp);
    var fl = mk('filter', { id: id + 'b', filterUnits: 'userSpaceOnUse', x: -60, y: -80, width: 340, height: 200 }, defs);
    mk('feGaussianBlur', { stdDeviation: 0.55 }, fl);
    var rg = mk('radialGradient', { id: id + 'r' }, defs);
    mk('stop', { offset: 0, 'stop-color': bc, 'stop-opacity': 0.95 }, rg); mk('stop', { offset: 0.35, 'stop-color': bc, 'stop-opacity': 0.35 }, rg); mk('stop', { offset: 1, 'stop-color': bc, 'stop-opacity': 0 }, rg);

    var root = mk('g', { fill: col }, svg);
    // traînée lumineuse de la tête de club + balayage du manche (flou de bougé)
    var smear = mk('path', { fill: col, opacity: 0 }, root);
    var glow = mk('path', { fill: col, opacity: 0, filter: 'url(#' + id + 'b)' }, root);
    var trail = mk('path', { fill: col, opacity: 0 }, root);
    var swoosh = mk('path', { d: DATA.swoosh, mask: 'url(#' + id + 'm)' }, root);
    var fig = mk('g', {}, root);
    var back = mk('path', { d: DATA.back }, fig);
    var body = mk('path', { d: DATA.body }, fig);
    var arms = mk('path', { fill: 'none', stroke: col, 'stroke-width': 0.62, 'stroke-linecap': 'round' }, fig);
    var club = mk('path', { d: DATA.club }, fig);
    var head = mk('path', { d: DATA.head }, fig);
    var txt = null;
    if (text) {
      txt = mk('g', { mask: 'url(#' + id + 't)' }, root);
      var tg = mk('g', { fill: 'none', stroke: col, 'stroke-width': 1.7, 'stroke-linejoin': 'miter', 'stroke-miterlimit': 6, 'clip-path': 'url(#' + id + 'c)' }, txt);
      mk('path', { d: T1.join(''), 'class': 'age-swing__l1' }, tg);
      mk('path', { d: T2.join(''), 'class': 'age-swing__l2' }, tg);
    }
    var flash = mk('circle', { cx: BALL[0], cy: BALL[1], r: 0, fill: 'url(#' + id + 'r)', opacity: 0 }, root);
    var ring = mk('circle', { cx: BALL[0], cy: BALL[1], r: 0, fill: 'none', stroke: bc, 'stroke-width': 0.18, opacity: 0 }, root);
    var dots = mk('path', { fill: 'none', stroke: bc, 'stroke-width': 0.62, 'stroke-linecap': 'round', 'stroke-dasharray': '0 2.1', opacity: 0 }, root);
    var ball = mk('circle', { cx: BALL[0], cy: BALL[1], r: BR, fill: bc }, root);

    container.appendChild(svg);
    var SWL = swc.getTotalLength ? swc.getTotalLength() : 170;
    swc.setAttribute('stroke-dasharray', SWL + ' ' + (SWL + 10));
    var SWIMP = DATA.swImp; // part de l'arc dessinée au moment de l'impact

    function clubXf(g) {
      var d = g.P.ph - PH0;
      return 'translate(' + f2(g.H[0]) + ' ' + f2(g.H[1]) + ') rotate(' + f2(d) + ') rotate(' + f2(BETA0) + ') scale(1 ' + f2(g.P.s) + ') rotate(' + f2(-BETA0) + ') translate(' + (-G0[0]) + ' ' + (-G0[1]) + ')';
    }
    function headXf(g) {
      return 'translate(' + f2(g.C[0]) + ' ' + f2(g.C[1]) + ') rotate(' + f2(g.P.ph - PH0) + ') translate(' + (-HD0[0]) + ' ' + (-HD0[1]) + ')';
    }
    function ribbon(pts, w0) { // ruban effilé le long de pts (du plus ancien au plus récent)
      var n = pts.length; if (n < 2) return '';
      var L = [], R = [];
      for (var i = 0; i < n; i++) {
        var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
        var ww = w0 * Math.pow(i / (n - 1), 1.4) / 2;
        L.push([pts[i][0] - dy / l * ww, pts[i][1] + dx / l * ww]); R.push([pts[i][0] + dy / l * ww, pts[i][1] - dx / l * ww]);
      }
      var s = 'M' + f2(L[0][0]) + ',' + f2(L[0][1]);
      for (i = 1; i < n; i++) s += 'L' + f2(L[i][0]) + ',' + f2(L[i][1]);
      for (i = n - 1; i >= 0; i--) s += 'L' + f2(R[i][0]) + ',' + f2(R[i][1]);
      return s + 'Z';
    }

    var lastImpact = false;
    function render(t) {
      // apparition
      var pin = ease('power3.out')(seg(t, 0, 0.5));
      fig.setAttribute('opacity', f2(pin));
      fig.setAttribute('transform', 'translate(0 ' + f2((1 - pin) * 2.2) + ')');
      // squelette
      var g = geom(t);
      var kx = Math.tan(g.P.k * Math.PI / 180);
      var sk = 'translate(0 ' + FEET + ') matrix(1 0 ' + f2(-kx) + ' 1 0 0) translate(0 ' + (-FEET) + ')';
      body.setAttribute('transform', sk);
      back.setAttribute('transform', 'translate(0 ' + FEET + ') matrix(1 0 ' + f2(-kx * 0.55) + ' 1 0 0) translate(0 ' + (-FEET) + ')');
      club.setAttribute('transform', clubXf(g));
      head.setAttribute('transform', headXf(g));
      var mid = [(g.A[0] + g.H[0]) / 2, (g.A[1] + g.H[1]) / 2];
      arms.setAttribute('d', 'M' + f2(g.A[0]) + ',' + f2(g.A[1]) + 'Q' + f2(mid[0] + 0.15) + ',' + f2(mid[1] - 0.25) + ' ' + f2(g.H[0]) + ',' + f2(g.H[1]));
      // traînée de la tête de club (descente + début du traversé)
      var tv = seg(t, T.DS + 0.06, T.IMP - 0.02) * (1 - seg(t, T.IMP + 0.06, T.IMP + 0.42));
      if (tv > 0.001) {
        // échantillons récents de la tête de club, tronqués à une longueur d'arc fixe (traînée fine et régulière)
        var pts = [], hs = [], M = 64, dt = 0.0016, acc = 0, prev = null;
        for (var i = 0; i <= M; i++) {
          var gg = geom(Math.max(0, t - i * dt));
          if (prev) { acc += Math.hypot(gg.C[0] - prev[0], gg.C[1] - prev[1]); if (acc > 20) break; }
          pts.unshift(gg.C); hs.unshift(gg.H); prev = gg.C;
        }
        trail.setAttribute('d', ribbon(pts, 1.0)); glow.setAttribute('d', ribbon(pts, 2.4));
        trail.setAttribute('opacity', f2(0.9 * tv)); glow.setAttribute('opacity', f2(0.45 * tv));
        var sp = [], step = Math.max(1, Math.floor(pts.length / 8));
        for (i = 0; i < pts.length; i += step) sp.push(pts[i]);
        sp.push(pts[pts.length - 1], hs[hs.length - 1]);
        for (i = hs.length - 1; i >= 0; i -= step) sp.push(hs[i]);
        smear.setAttribute('d', pts.length > 2 ? 'M' + sp.map(function (p) { return f2(p[0]) + ',' + f2(p[1]); }).join('L') + 'Z' : '');
        smear.setAttribute('opacity', f2(0.05 * tv));
      } else { trail.setAttribute('opacity', 0); glow.setAttribute('opacity', 0); smear.setAttribute('opacity', 0); }
      // grand arc : la queue apparaît pendant la descente, le reste suit le traversé
      var sw;
      if (t < T.DS + 0.05) sw = 0;
      else if (t < T.IMP) sw = SWIMP * ease('power2.in')(seg(t, T.DS + 0.05, T.IMP));
      else sw = lerp(SWIMP, 1, ease('power2.out')(seg(t, T.IMP, T.FIN + 0.05)));
      swc.setAttribute('stroke-dashoffset', f2(SWL * (1 - sw) + (sw >= 1 ? 0 : 0.01)));
      swoosh.setAttribute('opacity', sw > 0 ? 1 : 0);
      // impact
      var fp = seg(t, T.IMP, T.IMP + 0.42);
      if (fp > 0 && fp < 1) {
        var fe = ease('expo.out')(fp);
        flash.setAttribute('r', f2(1 + 5.5 * fe)); flash.setAttribute('opacity', f2(0.7 * (1 - ease('power1.in')(fp))));
        ring.setAttribute('r', f2(1.2 + 5 * fe)); ring.setAttribute('opacity', f2(0.45 * (1 - fp) * (1 - fp)));
      } else { flash.setAttribute('opacity', 0); ring.setAttribute('opacity', 0); }
      // balle
      var bp = ease('back.out(2.2)')(seg(t, 0.22, 0.6));
      if (t < T.IMP) {
        ball.setAttribute('cx', BALL[0]); ball.setAttribute('cy', BALL[1]); ball.setAttribute('r', f2(BR * bp));
        dots.setAttribute('opacity', 0);
      } else {
        var tl = text ? T.LAND : T.LAND + 0.1;
        var u = seg(t, T.IMP, tl), b = flight(u, text);
        var rr = b[2];
        if (text && t > tl) { // petit rebond d'atterrissage sur le « i »
          var q = seg(t, tl, tl + 0.4);
          rr = DR * (1 + 0.22 * Math.sin(q * Math.PI * 2.2) * (1 - q));
        }
        ball.setAttribute('cx', f2(b[0])); ball.setAttribute('cy', f2(b[1])); ball.setAttribute('r', f2(rr));
        ball.setAttribute('opacity', text ? 1 : f2(1 - seg(u, 0.72, 1)));
        var u0 = Math.max(0, u - 0.42), d = '';
        if (u - u0 > 0.01) {
          for (var j = 0; j <= 28; j++) { var pp = flight(lerp(u0, u, j / 28), text); d += (j ? 'L' : 'M') + f2(pp[0]) + ',' + f2(pp[1]); }
        }
        dots.setAttribute('d', d);
        dots.setAttribute('opacity', f2(0.55 * (1 - seg(t, tl - 0.12, tl + 0.18))));
      }
      // texte
      if (txt) {
        var p1 = ease('power3.inOut')(seg(t, T.TXT, T.TXT + 0.62)), p2 = ease('power3.inOut')(seg(t, T.TXT + 0.1, T.TXT + 0.72));
        tr1.setAttribute('x', f2(lerp(-62, 82, p1))); tr2.setAttribute('x', f2(lerp(-62, 82, p2)));
        txt.setAttribute('opacity', f2(seg(t, T.TXT, T.TXT + 0.25)));
      }
      var imp = t >= T.IMP;
      if (imp && !lastImpact && opts.onImpact && playing) { try { opts.onImpact(); } catch (e) { } }
      lastImpact = imp;
    }

    var st = { t: 0 }, playing = false, tl;
    if (!gsap) { st.t = T.END; render(T.END); return { tl: null, el: svg, destroy: function () { svg.remove(); } }; }
    if (reduce) {
      st.t = T.END; render(T.END);
      tl = gsap.timeline({ paused: true });
      tl.to(st, { t: T.END, duration: 0.01 });
      if (opts.onDone) tl.call(opts.onDone);
    } else {
      render(0);
      tl = gsap.timeline({ paused: true, repeat: opts.loop ? -1 : 0, repeatDelay: 1.2,
        onStart: function () { playing = true; }, onRepeat: function () { lastImpact = false; } });
      // le rendu est piloté par une propriété (getter/setter), donc il suit aussi seek()/progress()/scrub
      // même quand GSAP supprime les callbacks.
      var cur = 0;
      var drv = { t: function (v) { if (arguments.length) { cur = v; render(v); } return cur; } };
      tl.to(drv, { t: T.END, duration: T.END, ease: 'none', lazy: false });
      if (opts.onDone) tl.call(function () { if (!tl.reversed()) opts.onDone(); }, null, T.END);
    }
    return {
      tl: tl, el: svg, duration: T.END, impactAt: T.IMP,
      render: function (p) { render(cl(p) * T.END); },
      destroy: function () { if (tl) tl.kill(); if (svg.parentNode) svg.parentNode.removeChild(svg); }
    };
  }

  function scroll(container, opts) {
    opts = opts || {};
    var o = {}; for (var k in opts) o[k] = opts[k];
    o.loop = false;
    var r = mount(container, o), io = null, st = null;
    if (!r.tl) return r;
    var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { r.tl.progress(1); return r; }
    if (w.ScrollTrigger && w.gsap) {
      w.gsap.registerPlugin(w.ScrollTrigger);
      st = w.ScrollTrigger.create({ trigger: container, start: opts.start || 'top bottom', end: opts.end || 'bottom bottom',
        scrub: opts.scrub == null ? 0.7 : opts.scrub, animation: r.tl });
    } else if ('IntersectionObserver' in w) {
      io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { r.tl.play(0); io.disconnect(); io = null; } });
      }, { threshold: 0.35 });
      io.observe(container);
    } else { r.tl.play(0); }
    var d0 = r.destroy;
    r.st = st;
    r.destroy = function () { if (st) st.kill(); if (io) io.disconnect(); d0(); };
    return r;
  }

  w.AGESwing = { mount: mount, scroll: scroll, version: '2.0' };
})(window);
