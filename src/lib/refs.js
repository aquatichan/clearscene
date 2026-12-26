/* Citation bank. Numbers match the bank; each entry supports one claim. */
(function (global) {
  'use strict';

  var list = [
    { n: 1, doi: '10.1167/7.2.17',
      cite: 'Rosenholtz, R., Li, Y., & Nakano, L. (2007). Measuring visual clutter. Journal of Vision, 7(2), 17, 1\u201322.',
      supports: 'Feature Congestion and Edge Density measure clutter on arbitrary images and correlate with visual-search performance; color variability is captured by Feature Congestion and not by Edge Density.' },
    { n: 2, doi: '10.1145/1054972.1055078',
      cite: 'Rosenholtz, R., Li, Y., Mansfield, J., & Jin, Z. (2005). Feature congestion: A measure of display clutter. Proc. ACM CHI 2005, 761\u2013770.',
      supports: 'A display is more cluttered the harder it is to add a new item that would reliably draw attention.' },
    { n: 3, doi: '10.1038/226177a0',
      cite: 'Bouma, H. (1970). Interaction effects in parafoveal letter recognition. Nature, 226, 177\u2013178.',
      supports: 'Flankers interfere with letter identification within roughly half the target\u2019s eccentricity.' },
    { n: 4, doi: '10.1038/nn.2187',
      cite: 'Pelli, D. G., & Tillman, K. A. (2008). The uncrowded window of object recognition. Nature Neuroscience, 11, 1129\u20131135.',
      supports: 'Objects identifiable alone become unrecognizable among close flankers.' },
    { n: 5, doi: '10.1016/j.visres.2007.12.009',
      cite: 'Levi, D. M. (2008). Crowding, an essential bottleneck for object recognition: A mini-review. Vision Research, 48(5), 635\u2013654.',
      supports: 'Nearby contours impair recognition in clutter.' },
    { n: 6, doi: '10.1111/opo.13447',
      cite: 'Van Hove, C., Damiano, C., & Ben Itzhak, N. (2025). The relation between clutter and visual fatigue in children with cerebral visual impairment. Ophthalmic & Physiological Optics, 45(2), 514\u2013541.',
      supports: 'In 72 children with CVI, some algorithmic clutter metrics correlated with observed clutter and none with visual fatigue.' },
    { n: 7, doi: '10.1016/j.ridd.2022.104364',
      cite: 'Zhang, X., Manley, C. E., Micheletti, S., Tesic, I., Bennett, C. R., Fazzi, E. M., & Merabet, L. B. (2022). Assessing visuospatial processing in cerebral visual impairment using a novel and naturalistic static visual search task. Research in Developmental Disabilities, 131, 104364.',
      supports: 'In 38 people with CVI and 53 controls, the CVI group did worse at both the smallest and the largest spacing tested.' },
    { n: 8, doi: '10.1016/j.ridd.2024.104767',
      cite: 'Hokken, M. J., Stein, N., Pereira, R. R., Rours, I. G. I. J. G., Frens, M. A., van der Steen, J., Pel, J. J. M., & Kooiker, M. J. G. (2024). Eyes on CVI: Eye movements unveil distinct visual search patterns in cerebral visual impairment compared to ADHD, dyslexia, and neurotypical children. Research in Developmental Disabilities, 151, 104767.',
      supports: 'Search was more impaired in the CVI group than in ADHD, dyslexia and neurotypical groups, especially in crowded or unstructured displays.' },
    { n: 9, doi: '10.1186/1471-2415-12-27',
      cite: 'Huurneman, B., Boonstra, F. N., Cox, R. F. A., Cillessen, A. H. N., & van Rens, G. (2012). A systematic review on \u2018foveal crowding\u2019 in visually impaired children and perceptual learning as a method to reduce crowding. BMC Ophthalmology, 12, 27.',
      supports: 'A systematic review reports a magnitude of crowding effect in children with CVI about three times that of adults with normal vision.' },
    { n: 10, doi: '10.3390/children9081114',
      cite: 'Manley, C. E., Bennett, C. R., & Merabet, L. B. (2022). Assessing higher-order visual processing in cerebral visual impairment using naturalistic virtual-reality-based visual search tasks. Children, 9(8), 1114.',
      supports: 'People with CVI showed impaired visual search in virtual reality, with a trend of worsening as task demand rose, including those with normal or near-normal acuity.' },
    { n: 11, doi: '10.1038/s41598-024-53642-8',
      cite: 'Walter, K., Manley, C. E., Bex, P. J., & Merabet, L. B. (2024). Visual search patterns during exploration of naturalistic scenes are driven by saliency cues in individuals with cerebral visual impairment. Scientific Reports, 14, 3074. A correction was published the same year.',
      supports: 'Visual search patterns in people with CVI were driven mainly by image salience.' }
  ];

  var api = { list: list };
  (global.CS = global.CS || {}).refs = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
