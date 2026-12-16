/*! A Golfing Experience — animation de marque « le swing » (v3)
 *  Le monogramme du logo, redessiné en vectoriel, fait un vrai swing et envoie la balle,
 *  qui retombe en point sur le « i » de GOLFING.
 *  API : AGESwing.mount(container, opts) -> { tl, el, destroy() }
 *        AGESwing.scroll(container, opts) -> { tl, el, st, destroy() }
 *  opts : { color:'#fff', ball:'#fff', text:true, loop:false, fast:false, onImpact:fn, onDone:fn,
 *           base:'', png:'auto' }
 *  Durée : ~1,45 s (impact à 0,70 s) ; fast:true -> ~0,9 s (impact à 0,43 s), pour les transitions de page.
 *  png : à la fin, fondu très bref vers le vrai base+'img/logo-w.png' (pose finale = logo officiel au pixel près).
 *        'auto' : seulement quand le logo est affiché assez petit pour que le PNG (202×50) reste net ;
 *        true : toujours ; false : jamais (le vecteur, ajusté sur le PNG, reste seul).
 *  Dépend de GSAP 3 (window.gsap). ScrollTrigger facultatif pour scroll().
 */
(function (w) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var DATA = {"body":"M24.433,2.119C24.455,2.215,24.383,2.507,24.457,2.757C24.545,3.01,24.766,3.36,24.917,3.671C25.056,3.992,25.22,4.334,25.304,4.672C25.364,5.012,25.396,5.359,25.296,5.688C25.186,6.009,24.899,6.332,24.694,6.637C24.5,6.94,24.19,7.253,24.199,7.558C24.232,7.869,24.568,8.194,24.852,8.514C25.146,8.838,25.564,9.173,25.87,9.5C26.181,9.828,26.455,10.164,26.683,10.489C26.907,10.811,27.098,11.139,27.217,11.453C27.345,11.764,27.341,12.083,27.432,12.392C27.516,12.703,27.63,13.031,27.712,13.356C27.791,13.691,27.9,14.043,27.924,14.391C27.946,14.742,27.914,15.103,27.892,15.451C27.891,15.795,27.881,16.143,27.881,16.474C27.888,16.8,27.908,17.129,27.899,17.442C27.9,17.75,27.88,18.067,27.858,18.376C27.834,18.691,27.799,19.027,27.753,19.368C27.716,19.723,27.657,20.102,27.608,20.479C27.559,20.858,27.52,21.243,27.46,21.609C27.41,21.964,27.34,22.318,27.27,22.651C27.2,22.978,27.12,23.309,27.04,23.629C26.96,23.948,26.87,24.277,26.77,24.598C26.67,24.921,26.56,25.256,26.44,25.584C26.33,25.913,26.21,26.254,26.1,26.584C26,26.914,25.91,27.25,25.8,27.573C25.68,27.893,25.54,28.22,25.41,28.536C25.28,28.853,25.13,29.184,24.99,29.51C24.86,29.841,24.74,30.187,24.6,30.524C24.46,30.86,24.31,31.202,24.16,31.527C24,31.844,23.831,32.166,23.651,32.474C23.482,32.784,23.314,33.11,23.136,33.434C22.949,33.767,22.752,34.12,22.565,34.471C22.378,34.825,22.211,35.19,22.023,35.543C21.824,35.892,21.614,36.247,21.403,36.586C21.189,36.921,20.974,37.262,20.756,37.588C20.536,37.911,20.324,38.24,20.091,38.559C19.859,38.876,19.607,39.205,19.368,39.525C19.13,39.849,18.913,40.186,18.665,40.517C18.415,40.853,18.14,41.203,17.86,41.547C17.574,41.896,17.234,42.257,16.982,42.609C16.743,42.957,16.339,43.639,16.413,43.644C16.498,43.639,17.112,42.957,17.465,42.608C17.824,42.257,18.177,41.896,18.523,41.547C18.881,41.202,19.24,40.851,19.569,40.514C19.897,40.181,20.175,39.841,20.481,39.513C20.786,39.187,21.098,38.851,21.386,38.526C21.67,38.199,21.927,37.861,22.177,37.53C22.43,37.197,22.678,36.852,22.912,36.516C23.145,36.181,23.37,35.837,23.609,35.506C23.843,35.177,24.092,34.842,24.325,34.518C24.55,34.195,24.757,33.861,24.983,33.535C25.198,33.208,25.422,32.867,25.634,32.534C25.855,32.197,26.075,31.848,26.275,31.506C26.484,31.161,26.674,30.806,26.865,30.459C27.049,30.114,27.226,29.762,27.416,29.423C27.611,29.088,27.807,28.747,28.003,28.42C28.197,28.096,28.394,27.763,28.563,27.441C28.723,27.12,28.855,26.789,28.999,26.467C29.131,26.145,29.291,25.811,29.433,25.485C29.59,25.157,29.783,24.815,29.916,24.48C30.05,24.139,30.127,23.782,30.259,23.428C30.403,23.068,30.556,22.693,30.729,22.326C30.903,21.961,31.109,21.591,31.24,21.241C31.345,20.901,31.406,20.564,31.453,20.249C31.488,19.947,31.55,19.647,31.59,19.369C31.662,19.101,31.724,18.83,31.814,18.57C31.903,18.304,31.985,18.017,32.074,17.723C32.167,17.409,32.262,17.065,32.332,16.714C32.396,16.347,32.449,15.959,32.481,15.573C32.523,15.18,32.536,14.773,32.55,14.375C32.573,13.98,32.566,13.58,32.567,13.2C32.566,12.829,32.563,12.46,32.57,12.113C32.567,11.778,32.594,11.446,32.593,11.137C32.603,10.839,32.654,10.54,32.596,10.256C32.546,9.971,32.414,9.67,32.289,9.369C32.15,9.058,31.978,8.726,31.825,8.397C31.662,8.065,31.531,7.723,31.364,7.395C31.191,7.072,31.013,6.745,30.82,6.432C30.623,6.121,30.43,5.799,30.192,5.484C29.958,5.167,29.686,4.836,29.375,4.514C29.061,4.191,28.702,3.86,28.297,3.542C27.874,3.228,27.466,2.867,26.893,2.6C26.321,2.335,25.201,2.032,24.865,1.929Z","back":"M33.526,17.073C33.492,17.103,33.408,17.219,33.345,17.415C33.283,17.62,33.213,18.011,33.137,18.334C33.064,18.681,33.015,19.059,32.919,19.441C32.825,19.826,32.682,20.215,32.569,20.58C32.457,20.926,32.343,21.262,32.207,21.571C32.078,21.868,31.894,22.167,31.764,22.452C31.619,22.736,31.509,23.03,31.385,23.315C31.248,23.602,31.14,23.903,30.992,24.197C30.855,24.494,30.63,24.804,30.538,25.109C30.449,25.417,30.453,25.74,30.462,26.058C30.475,26.384,30.551,26.728,30.599,27.073C30.636,27.433,30.691,27.818,30.713,28.211C30.742,28.622,30.757,29.055,30.76,29.483C30.763,29.907,30.759,30.326,30.747,30.715C30.75,31.08,30.736,31.432,30.736,31.755C30.736,32.068,30.737,32.385,30.726,32.694C30.713,33.007,30.688,33.336,30.66,33.663C30.64,33.997,30.617,34.347,30.582,34.693C30.546,35.043,30.49,35.405,30.444,35.757C30.4,36.105,30.369,36.457,30.343,36.789C30.311,37.111,30.283,37.43,30.266,37.729C30.238,38.016,30.227,38.305,30.191,38.576C30.14,38.842,30.095,39.118,30.029,39.39C29.965,39.676,29.887,39.993,29.818,40.328C29.768,40.691,29.708,41.088,29.674,41.492C29.634,41.901,29.563,42.294,29.559,42.704C29.539,43.094,29.521,43.862,29.584,43.861C29.635,43.843,29.812,43.059,29.904,42.665C29.983,42.262,30.052,41.886,30.114,41.501C30.178,41.124,30.249,40.75,30.332,40.404C30.44,40.076,30.571,39.754,30.694,39.452C30.834,39.153,30.968,38.841,31.092,38.529C31.214,38.207,31.314,37.864,31.41,37.524C31.505,37.184,31.587,36.837,31.679,36.508C31.769,36.188,31.87,35.867,31.96,35.561C32.06,35.255,32.16,34.934,32.251,34.615C32.332,34.284,32.403,33.933,32.476,33.583C32.55,33.228,32.616,32.861,32.693,32.504C32.773,32.149,32.854,31.787,32.934,31.438C33.003,31.092,33.07,30.74,33.132,30.401C33.19,30.066,33.243,29.724,33.294,29.396C33.344,29.072,33.383,28.743,33.433,28.428C33.486,28.118,33.55,27.8,33.596,27.494C33.643,27.186,33.672,26.864,33.711,26.544C33.752,26.217,33.793,25.871,33.834,25.525C33.867,25.171,33.912,24.798,33.948,24.427C33.975,24.05,33.993,23.657,34.022,23.275C34.04,22.896,34.066,22.515,34.069,22.156C34.08,21.812,34.067,21.472,34.051,21.155C34.043,20.85,34.004,20.544,33.983,20.257C33.951,19.977,33.948,19.691,33.905,19.417C33.861,19.14,33.798,18.848,33.724,18.558C33.65,18.259,33.515,17.86,33.469,17.624C33.419,17.381,33.456,17.212,33.428,17.129Z","swoosh":"M33.212,10.043C33.259,9.966,33.212,9.699,33.47,9.569C33.729,9.447,34.397,9.381,34.754,9.27C35.109,9.153,35.317,9.042,35.624,8.907C35.941,8.762,36.325,8.598,36.722,8.447C37.134,8.301,37.569,8.158,38.027,8.019C38.488,7.881,38.951,7.736,39.399,7.6C39.838,7.454,40.258,7.309,40.674,7.173C41.094,7.038,41.515,6.905,41.962,6.784C42.408,6.656,42.884,6.539,43.376,6.424C43.881,6.311,44.384,6.187,44.913,6.074C45.425,5.96,45.96,5.846,46.5,5.741C47.028,5.634,47.586,5.536,48.157,5.447C48.741,5.356,49.34,5.283,49.972,5.199C50.607,5.114,51.275,5.036,51.966,4.958C52.66,4.889,53.398,4.809,54.152,4.769C54.914,4.721,55.717,4.704,56.541,4.72C57.387,4.738,58.262,4.768,59.15,4.85C60.036,4.932,60.943,5.033,61.817,5.192C62.676,5.359,63.541,5.545,64.346,5.821C65.136,6.088,65.936,6.419,66.639,6.835C67.358,7.255,68.041,7.751,68.616,8.33C69.178,8.902,69.664,9.556,70.02,10.259C70.355,10.962,70.571,11.754,70.671,12.544C70.759,13.343,70.731,14.199,70.619,15.033C70.516,15.863,70.298,16.727,70.024,17.545C69.748,18.354,69.355,19.161,68.952,19.906C68.537,20.637,68.041,21.338,67.565,21.991C67.085,22.632,66.563,23.246,66.105,23.836C65.661,24.435,65.295,25.013,64.876,25.569C64.458,26.133,64.09,26.674,63.605,27.171C63.132,27.684,62.573,28.163,62.006,28.609C61.451,29.063,60.768,29.475,60.243,29.877C59.717,30.299,59.243,30.698,58.815,31.081C58.377,31.475,57.989,31.846,57.587,32.199C57.149,32.545,56.738,32.861,56.302,33.17C55.869,33.463,55.45,33.741,55.052,34.005C54.668,34.266,54.309,34.516,53.961,34.745C53.622,34.983,53.286,35.202,52.95,35.412C52.621,35.632,52.299,35.833,51.972,36.045C51.653,36.247,51.332,36.448,51.019,36.638C50.696,36.837,50.394,37.026,50.082,37.204C49.772,37.381,49.464,37.558,49.159,37.726C48.865,37.904,48.573,38.072,48.28,38.241C47.985,38.411,47.685,38.57,47.369,38.74C47.058,38.9,46.742,39.06,46.414,39.22C46.098,39.38,45.785,39.54,45.47,39.7C45.162,39.86,44.871,40.02,44.566,40.18C44.274,40.35,43.973,40.51,43.669,40.67C43.352,40.83,43.031,41,42.707,41.16C42.37,41.32,42.03,41.47,41.678,41.63C41.315,41.79,40.951,41.94,40.579,42.1C40.208,42.27,39.831,42.43,39.439,42.6C39.06,42.78,38.667,42.95,38.265,43.13C37.856,43.3,37.445,43.48,37.002,43.66C36.555,43.831,36.101,44.012,35.59,44.183C35.079,44.355,34.455,44.518,33.93,44.702C33.393,44.896,33.01,45.122,32.407,45.327C31.804,45.532,31.038,45.725,30.377,45.916C29.74,46.114,29.115,46.311,28.502,46.496C27.889,46.669,27.276,46.843,26.634,46.996C25.969,47.15,25.295,47.284,24.598,47.419C23.9,47.556,23.22,47.684,22.548,47.803C21.896,47.924,21.274,48.046,20.655,48.149C20.04,48.254,19.431,48.35,18.8,48.426C18.154,48.503,17.5,48.559,16.819,48.606C16.124,48.651,15.428,48.685,14.712,48.696C13.989,48.706,13.272,48.705,12.544,48.683C11.82,48.661,11.113,48.622,10.406,48.565C9.71,48.501,9.035,48.418,8.358,48.297C7.688,48.185,7.031,48.042,6.366,47.835C5.7,47.625,5.005,47.373,4.379,47.071C3.752,46.773,3.306,46.58,2.64,46.074C1.975,45.576,0.959,44.594,0.401,44.064C-0.158,43.523,-0.7,42.966,-0.706,42.839C-0.716,42.702,-0.187,42.894,0.362,43.237C0.914,43.584,1.932,44.529,2.609,44.953C3.295,45.379,3.772,45.539,4.437,45.783C5.109,46.033,5.856,46.269,6.575,46.443C7.294,46.634,8.001,46.77,8.711,46.889C9.409,47.007,10.082,47.082,10.747,47.131C11.395,47.163,12.019,47.166,12.648,47.153C13.278,47.135,13.911,47.092,14.572,47.027C15.253,46.97,15.942,46.883,16.65,46.788C17.358,46.696,18.047,46.599,18.728,46.488C19.389,46.384,20.021,46.266,20.652,46.143C21.28,46.034,21.904,45.916,22.55,45.778C23.213,45.639,23.881,45.488,24.572,45.324C25.269,45.146,25.956,44.964,26.649,44.756C27.334,44.553,27.998,44.307,28.66,44.089C29.31,43.882,29.947,43.699,30.562,43.482C31.168,43.28,31.718,43.055,32.35,42.834C32.992,42.615,33.852,42.376,34.456,42.125C35.095,41.873,35.546,41.547,36.049,41.309C36.565,41.07,37.002,40.881,37.424,40.691C37.826,40.502,38.179,40.344,38.52,40.186C38.846,40.019,39.165,39.852,39.472,39.694C39.802,39.536,40.134,39.378,40.454,39.229C40.787,39.079,41.099,38.93,41.405,38.79C41.692,38.641,41.97,38.492,42.232,38.353C42.488,38.205,42.743,38.058,42.988,37.921C43.235,37.776,43.475,37.65,43.728,37.514C43.974,37.387,44.223,37.257,44.465,37.114C44.72,36.968,44.967,36.82,45.215,36.66C45.463,36.51,45.7,36.352,45.935,36.206C46.177,36.053,46.406,35.913,46.632,35.766C46.865,35.62,47.085,35.474,47.302,35.329C47.527,35.182,47.732,35.025,47.958,34.867C48.18,34.708,48.418,34.559,48.665,34.399C48.921,34.239,49.192,34.069,49.456,33.909C49.726,33.738,49.997,33.567,50.255,33.386C50.49,33.206,50.714,33.017,50.941,32.831C51.169,32.648,51.413,32.461,51.669,32.268C51.948,32.081,52.239,31.895,52.546,31.687C52.854,31.483,53.144,31.245,53.453,30.992C53.748,30.711,54.009,30.404,54.339,30.076C54.663,29.74,55.036,29.405,55.44,29.053C55.851,28.698,56.389,28.352,56.807,27.975C57.245,27.607,57.666,27.228,58.019,26.818C58.396,26.428,58.664,26.008,58.992,25.578C59.325,25.157,59.6,24.726,59.946,24.274C60.299,23.831,60.698,23.381,61.071,22.891C61.427,22.394,61.805,21.853,62.142,21.273C62.46,20.674,62.789,20.017,63.024,19.347C63.267,18.661,63.481,17.956,63.62,17.267C63.753,16.587,63.862,15.896,63.874,15.244C63.887,14.598,63.829,13.956,63.687,13.355C63.53,12.764,63.28,12.192,62.965,11.668C62.648,11.143,62.24,10.656,61.793,10.228C61.337,9.789,60.823,9.409,60.274,9.079C59.739,8.751,59.15,8.484,58.557,8.25C57.981,8.019,57.381,7.841,56.784,7.694C56.198,7.549,55.599,7.434,55.006,7.348C54.405,7.261,53.794,7.202,53.181,7.161C52.552,7.129,51.906,7.113,51.27,7.105C50.606,7.094,49.957,7.092,49.301,7.107C48.646,7.112,48.022,7.136,47.426,7.171C46.852,7.216,46.321,7.282,45.811,7.337C45.328,7.402,44.871,7.475,44.436,7.537C44.009,7.597,43.606,7.656,43.213,7.724C42.813,7.784,42.41,7.847,41.99,7.922C41.561,8.002,41.124,8.096,40.672,8.182C40.208,8.281,39.747,8.381,39.282,8.481C38.826,8.592,38.371,8.714,37.928,8.828C37.48,8.956,37.059,9.098,36.635,9.236C36.219,9.38,35.8,9.529,35.418,9.671C35.05,9.804,34.785,9.904,34.392,10.02C34.001,10.14,33.37,10.334,33.06,10.384C32.75,10.419,32.61,10.282,32.52,10.261Z","club":"M22.506,-0.134C22.197,-0.057,20.948,0.11,20.46,0.357C19.964,0.607,19.712,1.03,19.465,1.367C19.2,1.706,19.09,2.059,18.892,2.402C18.696,2.742,18.521,3.088,18.346,3.418C18.195,3.742,18.079,4.071,17.925,4.389C17.778,4.708,17.584,5.044,17.418,5.379C17.249,5.724,17.055,6.088,16.907,6.448C16.747,6.811,16.644,7.181,16.521,7.535C16.399,7.881,16.298,8.229,16.169,8.557C16.051,8.877,15.917,9.199,15.785,9.505C15.655,9.805,15.507,10.112,15.39,10.409C15.283,10.709,15.196,11.027,15.106,11.343C15.015,11.67,14.942,12.014,14.848,12.354C14.754,12.696,14.65,13.044,14.566,13.377C14.483,13.702,14.409,14.031,14.355,14.346C14.308,14.659,14.226,15.015,14.24,15.306C14.248,15.603,14.371,16.105,14.451,16.111C14.529,16.118,14.699,15.624,14.751,15.328C14.807,15.027,14.756,14.653,14.799,14.316C14.843,13.978,14.919,13.632,15.006,13.298C15.092,12.968,15.209,12.634,15.307,12.316C15.394,12.003,15.483,11.688,15.592,11.389C15.703,11.094,15.804,10.791,15.947,10.495C16.08,10.191,16.253,9.861,16.407,9.523C16.561,9.164,16.707,8.778,16.866,8.39C17.028,7.997,17.206,7.597,17.39,7.216C17.579,6.848,17.721,6.488,17.983,6.155C18.24,5.841,18.528,5.538,18.894,5.265C19.246,5.011,19.845,4.761,20.114,4.53C20.376,4.3,20.436,4.051,20.537,3.799C20.631,3.53,20.582,3.235,20.72,2.935C20.868,2.624,21.068,2.293,21.43,1.967C21.802,1.637,22.662,1.214,22.902,0.959C23.134,0.702,22.833,0.523,22.802,0.433Z","head":"M13.11,15.948C13.972,15.529,15.844,15.765,16.625,16.405C17.008,16.794,16.49,17.381,15.466,17.361C14.533,17.334,13.591,17.149,13.539,16.704C13.528,16.501,13.659,16.288,13.833,16.167Z","swcRev":"M-0.60,42.60C-0.42,42.74 -0.18,42.91 0.50,43.45C1.18,43.99 2.50,45.23 3.50,45.83C4.50,46.43 5.50,46.77 6.50,47.07C7.50,47.37 8.50,47.52 9.50,47.65C10.50,47.78 11.50,47.81 12.50,47.83C13.50,47.85 14.50,47.82 15.50,47.76C16.50,47.70 17.50,47.61 18.50,47.48C19.50,47.35 20.50,47.19 21.50,47.00C22.50,46.81 23.50,46.60 24.50,46.37C25.50,46.13 26.50,45.87 27.50,45.59C28.50,45.32 29.52,45.02 30.50,44.72C31.48,44.42 32.50,44.10 33.38,43.77C34.26,43.44 35.05,43.07 35.78,42.76C36.51,42.45 37.12,42.19 37.73,41.92C38.34,41.65 38.90,41.40 39.44,41.15C39.98,40.90 40.50,40.67 40.99,40.44C41.48,40.21 41.95,39.98 42.41,39.75C42.87,39.52 43.31,39.29 43.74,39.06C44.17,38.83 44.59,38.62 45.00,38.39C45.41,38.16 45.82,37.94 46.23,37.71C46.63,37.48 47.03,37.25 47.43,37.01C47.83,36.77 48.23,36.53 48.64,36.28C49.05,36.03 49.45,35.77 49.87,35.51C50.29,35.24 50.71,34.98 51.15,34.69C51.59,34.40 52.03,34.10 52.49,33.78C52.95,33.46 53.42,33.12 53.91,32.75C54.40,32.38 54.88,32.00 55.44,31.58C56.00,31.16 56.56,30.73 57.28,30.25C58.00,29.77 59.01,29.29 59.75,28.70C60.49,28.11 61.17,27.45 61.74,26.72C62.31,25.99 62.64,25.18 63.16,24.32C63.68,23.46 64.31,22.53 64.85,21.54C65.38,20.55 66.00,19.46 66.37,18.37C66.74,17.28 67.03,16.10 67.07,15.01C67.10,13.92 66.96,12.80 66.58,11.85C66.20,10.90 65.56,10.01 64.81,9.29C64.06,8.57 63.08,7.99 62.09,7.53C61.10,7.07 59.96,6.78 58.88,6.54C57.80,6.30 56.69,6.16 55.64,6.07C54.59,5.98 53.55,5.98 52.57,5.99C51.59,6.00 50.64,6.06 49.74,6.13C48.84,6.20 47.99,6.29 47.17,6.41C46.35,6.53 45.57,6.68 44.82,6.82C44.07,6.96 43.35,7.11 42.66,7.26C41.97,7.41 41.31,7.57 40.66,7.73C40.01,7.89 39.39,8.06 38.77,8.24C38.16,8.42 37.56,8.61 36.97,8.79C36.38,8.96 35.80,9.14 35.21,9.29C34.62,9.44 33.78,9.60 33.41,9.69C33.04,9.78 33.07,9.82 33.00,9.85","swImp":0.2373,"T1":["M85.32,24.875L91.25,8.475L97.18,24.95","M86.9,20H95.6","M112.85,11.025C112.4,10.25,110.9,8.875,109.15,8.85A4.85,4.425,0,0,0,104.05,13.5V19.275A4.5,4.35,0,0,0,108.9,23.65A4.625,4.55,0,0,0,113.5,19.1V16.65H108.75","M117.325,13.575A4.625,4.6,0,0,1,127.25,13.875V19A4.6,4.6,0,0,1,117.35,18.9Z","M131.44,7V23.6H140.45","M152.4,8.925H143.245V26","M143.22,16.46H151.15","M155.12,7V26","M160.325,26V8.575L170.15,23.725V7","M183.85,11.05C183.65,10.6,182.25,8.25,178.675,9.05A4.2,5.075,0,0,0,175.025,13.725V19.05A4.55,5.075,0,0,0,180.325,23.65A4.625,4.35,0,0,0,184.625,19.4V16.65H179.8"],"T2":["M94.725,27.825H85.55V42.575H94.7","M85.55,35.22H93.425","M96.17,26.85L106.26,43.9","M105.645,27.05L95.735,43.8","M109.235,44V27.85H114.3A3.99,3.99,0,0,1,114.3,35.83H109.21","M131.445,27.85H122.27V42.575H131.42","M122.12,35.22H130.17","M134.635,44V27.85H140.2A3.75,3.72,0,0,1,140,35.4H134.66","M140.065,35.625L144.35,43.8","M148.315,26V44","M162.57,27.85H153.395V42.575H162.545","M153.37,35.22H161.395","M165.74,45V27.45L176,42.75V26","M189.175,29.55C188.85,28.8,187.025,27.75,185.375,27.75A4.825,4.6,0,0,0,180.6,32.375V38.05A4.55,4.5,0,0,0,185.95,42.5C186.675,42.725,188.5,42.05,189.1,40.675","M202.76,27.825H193.285V42.575H202.86","M193.26,35.22H201.16"]};

  /* Textes « A GOLFING / EXPERIENCE » : DIN léger, recomposé en traits (unités du logo 202×50). */
  var T1 = DATA.T1, T2 = DATA.T2;   // A GOLFING / EXPERIENCE (traits ajustés sur logo-w.png)

  /* Repères de la pose du logo (unités du logo) */
  var G0 = [21.7, 0.45];          // mains / grip dans la pose finale
  var HD0 = [14.95, 16.45];       // tête de club dans la pose finale
  var S0 = [25.4, 4.6];           // pivot des épaules
  var ARM = [25.25, 1.8];         // attache des bras sur le buste
  var FEET = 43.5;                // ligne des pieds (pivot de la torsion)
  var BALL = [26.6, 42.1], BR = 1.75;
  var DOT = [155.1, 4.16], DR = 2.02;   // point du « i »
  var CLUBLEN = Math.hypot(HD0[0] - G0[0], HD0[1] - G0[1]);
  var CUT = 5;                    // longueur (le long du club) de la zone des mains, jamais étirée
  var PH0 = Math.atan2(HD0[1] - G0[1], HD0[0] - G0[0]) * 180 / Math.PI;           // angle du club dans le logo
  var BETA0 = Math.atan2(-(HD0[0] - G0[0]), HD0[1] - G0[1]) * 180 / Math.PI;      // +y -> axe du club
  var HA0 = Math.atan2(G0[1] - S0[1], G0[0] - S0[0]) * 180 / Math.PI;             // angle des mains (logo)
  var HR0 = Math.hypot(G0[0] - S0[0], G0[1] - S0[1]);

  /* Chronologie (secondes) */
  var T = { IN: 0, BS: 0.1, TOP: 0.45, DS: 0.49, IMP: 0.7, FIN: 1.0, SET: 1.22, LAND: 1.16, TXT: 0.76, PNG: 1.27, END: 1.45 };
  var FAST = 0.62;   // opts.fast : même swing joué ~1,6x plus vite (~0,9 s)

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
    if (t <= T.IMP) return mix(TOP2, IMPC, seg(t, T.DS, T.IMP), { _: 'power2.in', ph: 'power3.in', s: 'power2.in', k: 'power1.inOut' });
    if (t <= T.FIN) return mix(IMPC, OVER, seg(t, T.IMP, T.FIN), { _: 'power3.out', ph: 'power2.out', ah: 'power2.out', s: 'power4.out' });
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
    // club en deux morceaux : les mains (jamais étirées) + le manche (raccourci de perspective),
    // raccordés sur une coupe perpendiculaire à l'axe du club -> pas de « bosse » étirée aux mains
    var ux = (HD0[0] - G0[0]) / CLUBLEN, uy = (HD0[1] - G0[1]) / CLUBLEN;
    function half(a0, a1) { var p = [[a0, -30], [a1, -30], [a1, 30], [a0, 30]];
      return 'M' + p.map(function (q) { return f2(G0[0] + ux * q[0] - uy * q[1]) + ',' + f2(G0[1] + uy * q[0] + ux * q[1]); }).join('L') + 'Z'; }
    var kA = mk('clipPath', { id: id + 'ka' }, defs); mk('path', { d: half(-30, CUT + 0.08) }, kA);
    var kB = mk('clipPath', { id: id + 'kb' }, defs); mk('path', { d: half(CUT, 60) }, kB);
    var clubA = mk('path', { d: DATA.club, 'clip-path': 'url(#' + id + 'ka)' }, fig);
    var club = mk('path', { d: DATA.club, 'clip-path': 'url(#' + id + 'kb)' }, fig);
    var head = mk('path', { d: DATA.head }, fig);
    var txt = null;
    if (text) {
      txt = mk('g', { mask: 'url(#' + id + 't)' }, root);
      var tg = mk('g', { fill: 'none', stroke: col, 'stroke-width': 1.7, 'stroke-linejoin': 'miter', 'stroke-miterlimit': 6, 'clip-path': 'url(#' + id + 'c)' }, txt);
      mk('path', { d: T1.join(''), 'class': 'age-swing__l1' }, tg);
      mk('path', { d: T2.join(''), 'class': 'age-swing__l2' }, tg);
    }
    // vrai logo (PNG) pour la pose finale, teinté avec la couleur demandée via un masque
    var pngOn = opts.png == null ? 'auto' : opts.png, pngOk = false, pngG = null, pngDec = null;
    if (pngOn) {
      var src = (opts.base || '') + 'img/logo-w.png';
      var pm = mk('mask', { id: id + 'p', maskUnits: 'userSpaceOnUse', x: -2, y: -2, width: 206, height: 54 }, defs);
      var pim = mk('image', { x: 0, y: 0, width: 202, height: 50, preserveAspectRatio: 'none' }, pm);
      pngG = mk('rect', { x: 0, y: 0, width: text ? 202 : 80, height: 50, fill: col, mask: 'url(#' + id + 'p)', opacity: 0 }, root);
    }
    function pngWanted() { // 'auto' : seulement si le PNG (202×50) reste net à la taille affichée
      if (pngOn !== 'auto') return true;
      var r = svg.getBoundingClientRect(), u = Math.min(r.width / (text ? 204 : 72), r.height / 52) * (w.devicePixelRatio || 1);
      return u > 0 ? u <= 2.6 : null;   // null : pas encore mis en page, on redécidera au moment du fondu
    }
    function loadPng() { // charge le PNG seulement s'il doit servir (aucune requête pour le grand écran de chargement)
      if (pngG.__l) return; pngG.__l = 1;
      pim.setAttributeNS('http://www.w3.org/1999/xlink', 'href', src); pim.setAttribute('href', src);
      var pre = new Image(); pre.onload = function () { pngOk = true; if (cur >= T.PNG) render(cur); }; pre.src = src;
    }
    function usePng() { // décidé une fois par lecture, au moment du fondu
      if (!pngG) return false;
      if (pngDec == null) { pngDec = pngWanted(); if (pngDec) loadPng(); }
      return !!pngDec && pngOk;
    }
    var flash = mk('circle', { cx: BALL[0], cy: BALL[1], r: 0, fill: 'url(#' + id + 'r)', opacity: 0 }, root);
    var ring = mk('circle', { cx: BALL[0], cy: BALL[1], r: 0, fill: 'none', stroke: bc, 'stroke-width': 0.18, opacity: 0 }, root);
    var dots = mk('path', { fill: 'none', stroke: bc, 'stroke-width': 0.62, 'stroke-linecap': 'round', 'stroke-dasharray': '0 2.1', opacity: 0 }, root);
    var ball = mk('circle', { cx: BALL[0], cy: BALL[1], r: BR, fill: bc }, root);

    container.appendChild(svg);
    if (pngG && pngWanted() !== false) loadPng();
    var SWL = swc.getTotalLength ? swc.getTotalLength() : 170;
    swc.setAttribute('stroke-dasharray', SWL + ' ' + (SWL + 10));
    var SWIMP = DATA.swImp; // part de l'arc dessinée au moment de l'impact

    function clubXf(g, hands) {
      var d = g.P.ph - PH0, s2 = (CLUBLEN * g.P.s - CUT) / (CLUBLEN - CUT);
      var sc = hands ? '' : ' translate(0 ' + CUT + ') scale(1 ' + f2(s2) + ') translate(0 ' + (-CUT) + ')';
      return 'translate(' + f2(g.H[0]) + ' ' + f2(g.H[1]) + ') rotate(' + f2(d) + ') rotate(' + f2(BETA0) + ')' + sc + ' rotate(' + f2(-BETA0) + ') translate(' + (-G0[0]) + ' ' + (-G0[1]) + ')';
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

    var lastImpact = false, cur = 0;
    function render(t) {
      // apparition
      var pin = ease('power3.out')(seg(t, 0, 0.16));
      fig.setAttribute('opacity', f2(pin));
      fig.setAttribute('transform', 'translate(0 ' + f2((1 - pin) * 2.2) + ')');
      // squelette
      var g = geom(t);
      var kx = Math.tan(g.P.k * Math.PI / 180);
      var sk = 'translate(0 ' + FEET + ') matrix(1 0 ' + f2(-kx) + ' 1 0 0) translate(0 ' + (-FEET) + ')';
      body.setAttribute('transform', sk);
      back.setAttribute('transform', 'translate(0 ' + FEET + ') matrix(1 0 ' + f2(-kx * 0.55) + ' 1 0 0) translate(0 ' + (-FEET) + ')');
      club.setAttribute('transform', clubXf(g)); clubA.setAttribute('transform', clubXf(g, true));
      head.setAttribute('transform', headXf(g));
      var mid = [(g.A[0] + g.H[0]) / 2, (g.A[1] + g.H[1]) / 2];
      arms.setAttribute('d', 'M' + f2(g.A[0]) + ',' + f2(g.A[1]) + 'Q' + f2(mid[0] + 0.15) + ',' + f2(mid[1] - 0.25) + ' ' + f2(g.H[0]) + ',' + f2(g.H[1]));
      // traînée de la tête de club (descente + début du traversé)
      var tv = seg(t, T.DS + 0.03, T.IMP - 0.02) * (1 - seg(t, T.IMP + 0.04, T.IMP + 0.26));
      if (tv > 0.001) {
        // échantillons récents de la tête de club, tronqués à une longueur d'arc fixe (traînée fine et régulière)
        var pts = [], hs = [], M = 64, dt = 0.0011, acc = 0, prev = null;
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
      if (t < T.DS + 0.03) sw = 0;
      else if (t < T.IMP) sw = SWIMP * ease('power2.in')(seg(t, T.DS + 0.03, T.IMP));
      else sw = lerp(SWIMP, 1, ease('power2.out')(seg(t, T.IMP, T.FIN + 0.03)));
      swc.setAttribute('stroke-dashoffset', f2(SWL * (1 - sw) + (sw >= 1 ? 0 : 0.01)));
      swoosh.setAttribute('opacity', sw > 0 ? 1 : 0);
      // impact
      var fp = seg(t, T.IMP, T.IMP + 0.28);
      if (fp > 0 && fp < 1) {
        var fe = ease('expo.out')(fp);
        flash.setAttribute('r', f2(1 + 5.5 * fe)); flash.setAttribute('opacity', f2(0.7 * (1 - ease('power1.in')(fp))));
        ring.setAttribute('r', f2(1.2 + 5 * fe)); ring.setAttribute('opacity', f2(0.45 * (1 - fp) * (1 - fp)));
      } else { flash.setAttribute('opacity', 0); ring.setAttribute('opacity', 0); }
      // balle
      var bp = ease('back.out(2.2)')(seg(t, 0.03, 0.24));
      if (t < T.IMP) {
        ball.setAttribute('cx', BALL[0]); ball.setAttribute('cy', BALL[1]); ball.setAttribute('r', f2(BR * bp));
        dots.setAttribute('opacity', 0);
      } else {
        var tl = text ? T.LAND : T.LAND + 0.1;
        var u = seg(t, T.IMP, tl), b = flight(u, text);
        var rr = b[2];
        if (text && t > tl) { // petit rebond d'atterrissage sur le « i »
          var q = seg(t, tl, tl + 0.2);
          rr = DR * (1 + 0.22 * Math.sin(q * Math.PI * 2.2) * (1 - q));
        }
        ball.setAttribute('cx', f2(b[0])); ball.setAttribute('cy', f2(b[1])); ball.setAttribute('r', f2(rr));
        ball.setAttribute('opacity', text ? 1 : f2(1 - seg(u, 0.72, 1)));
        var u0 = Math.max(0, u - 0.42), d = '';
        if (u - u0 > 0.01) {
          for (var j = 0; j <= 28; j++) { var pp = flight(lerp(u0, u, j / 28), text); d += (j ? 'L' : 'M') + f2(pp[0]) + ',' + f2(pp[1]); }
        }
        dots.setAttribute('d', d);
        dots.setAttribute('opacity', f2(0.55 * (1 - seg(t, tl - 0.08, tl + 0.1))));
      }
      // texte
      if (txt) {
        var p1 = ease('power3.inOut')(seg(t, T.TXT, T.TXT + 0.4)), p2 = ease('power3.inOut')(seg(t, T.TXT + 0.06, T.TXT + 0.46));
        tr1.setAttribute('x', f2(lerp(-62, 82, p1))); tr2.setAttribute('x', f2(lerp(-62, 82, p2)));
        txt.setAttribute('opacity', f2(seg(t, T.TXT, T.TXT + 0.16)));
      }
      var imp = t >= T.IMP;
      if (imp && !lastImpact && opts.onImpact && playing) { try { opts.onImpact(); } catch (e) { } }
      lastImpact = imp;
      // fondu final vers le vrai logo : le PNG monte par-dessus, puis le vecteur s'efface
      if (pngG) {
        var pv = t >= T.PNG && usePng() ? ease('sine.inOut')(seg(t, T.PNG, T.END - 0.04)) : 0;
        if (t < T.PNG - 0.05) pngDec = null;
        pngG.setAttribute('opacity', f2(pv));
        var vo = pv >= 1 ? 0 : 1;
        fig.setAttribute('opacity', f2(pin * vo)); swoosh.style.opacity = vo; if (txt) txt.style.opacity = vo;
        ball.style.opacity = (text && bc === col) ? vo : (text ? 1 : '');
      }
    }

    var st = { t: 0 }, playing = false, tl;
    var sc = opts.fast ? FAST : 1, D = T.END * sc;
    if (!gsap) { st.t = T.END; cur = T.END; render(T.END); return { tl: null, el: svg, duration: 0, impactAt: 0, render: function () { }, destroy: function () { if (svg.parentNode) svg.parentNode.removeChild(svg); } }; }
    if (reduce) {
      st.t = T.END; cur = T.END; render(T.END);
      tl = gsap.timeline({ paused: true });
      tl.to(st, { t: T.END, duration: 0.01 });
      if (opts.onDone) tl.call(opts.onDone);
    } else {
      render(0);
      tl = gsap.timeline({ paused: true, repeat: opts.loop ? -1 : 0, repeatDelay: 1.2,
        onStart: function () { playing = true; }, onRepeat: function () { lastImpact = false; } });
      // le rendu est piloté par une propriété (getter/setter), donc il suit aussi seek()/progress()/scrub
      // même quand GSAP supprime les callbacks.
      var drv = { t: function (v) { if (arguments.length) { cur = v; render(v); } return cur; } };
      tl.to(drv, { t: T.END, duration: D, ease: 'none', lazy: false });
      if (opts.onDone) tl.call(function () { if (!tl.reversed()) opts.onDone(); }, null, D);
    }
    return {
      tl: tl, el: svg, duration: D, impactAt: T.IMP * sc,
      render: function (p) { cur = cl(p) * T.END; render(cur); },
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

  w.AGESwing = { mount: mount, scroll: scroll, version: '3.0' };
})(window);
