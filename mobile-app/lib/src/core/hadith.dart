/// Shown in a gentle, non-blocking gray toast when the user lengthens the interval (DESIGN_DOCUMENT §2.1).
class Hadith {
  static const text = 'البخيلُ الذي من ذُكِرْتُ عندَه فلم يُصَلِّ عليَّ';
  static const grading = 'خلاصة حكم المحدث : حسن صحيح غريب';
  static const attribution =
      'الراوي : الحسين بن علي بن أبي طالب | المحدث : الترمذي | المصدر : سنن الترمذي';
  static const sourceUrl = 'https://dorar.net/hadith/sharh/36303';
}

bool shouldShowHadith(int previous, int next) => next > previous;
