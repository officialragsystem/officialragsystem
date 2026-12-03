// Topic > Subtopic > Category tree used to file every passage and to read the question.
// Shared by the build (scripts/tag.mjs tags passages) and the phone page (detects the topic of a question).
//
// Each node:
//   id    'topic/sub/category' (depth = number of parts)
//   en    English label, hi  Hindi label
//   k     regex: words that mark a PASSAGE as belonging here (lower-case text)
//   q     regex: extra words that mark a QUESTION as belonging here (abbreviations, Hindi). k is also used.
//   cat   regex on the document's category + title. Passages from other documents are not filed here.
//   home  (topics only) regex on the document category that is the main source for this topic; ranked a little higher
//   ctx   question must also name the parent topic (for words that are common elsewhere)
//   need  number of matches a passage needs (default 2; 1 for very specific phrases)
// To add a category: copy a line, change id/en/hi/k/q, push. The next build re-files every passage.

const R = (s) => new RegExp(s, 'i');
const NOT_RTI = R('^(?!RTI)');

export const TAX = [
  // ---------------- LEAVE ----------------
  { id: 'leave', home: R('Leave'), en: 'Leave', hi: 'अवकाश / छुट्टी', k: R('\\bleave\\b'), q: R('\\bleaves?\\b|अवकाश|छुट्टी|अवकाशों'), need: 3 },
  { id: 'leave/casual', en: 'Casual leave', hi: 'आकस्मिक अवकाश', k: R('casual leave'), q: R('\\bc\\.?\\s?l\\b|\\bc\\.\\s*leave|casual|आकस्मिक'), need: 1 },
  { id: 'leave/casual/third', en: 'One-third day (short CL, late attendance)', hi: 'एक तिहाई दिन', need: 1,
    k: R('1/3\\s*(rd)?\\s*day\\s*casual|one[- ]third\\s*(of a )?day|short casual leave|late attendance'),
    q: R('1\\s*/\\s*3|one[- ]?third|एक[- ]?तिहाई|short (casual )?leave|late attendance|late (coming|arrival)|देर से') },
  { id: 'leave/casual/half', en: 'Half day', hi: 'आधा दिन', need: 1,
    k: R('(half|½|1/2)[- ]?day\\s*casual|half a day'), q: R('half[- ]?day|½|1\\s*/\\s*2|आधे? दिन|आधा दिन') },
  { id: 'leave/casual/full', en: 'Full day and yearly limit', hi: 'पूरा दिन / वार्षिक सीमा', need: 1,
    k: R('(\\d+|ten|fifteen|twenty) days?\'? casual leave|casual leave.{0,60}(calendar year|in a year|per annum)|rate of casual leave|entitled (to )?casual'),
    q: R('full[- ]?day|how many (casual|cl)|casual leave.{0,20}(year|limit|entitle)|पूरे? दिन') },
  { id: 'leave/casual/special', en: 'Special casual leave', hi: 'विशेष आकस्मिक अवकाश', k: R('special casual leave'), q: R('special casual|special cl'), need: 1 },
  { id: 'leave/earned', en: 'Earned leave', hi: 'अर्जित अवकाश', k: R('earned leave'), q: R('\\bel\\b|earned|अर्जित'), need: 2 },
  { id: 'leave/earned/encashment', en: 'Leave encashment', hi: 'अवकाश नकदीकरण', k: R('encashment'), q: R('encash|नकदीकरण|नकद'), need: 1 },
  { id: 'leave/halfpay', en: 'Half pay leave', hi: 'अर्ध वेतन अवकाश', k: R('half pay leave'), q: R('\\bhpl\\b|half pay|अर्ध ?वेतन'), need: 2 },
  { id: 'leave/commuted', en: 'Commuted leave', hi: 'परिवर्तित अवकाश', k: R('commuted leave'), q: R('commuted leave|परिवर्तित'), need: 1 },
  { id: 'leave/notdue', en: 'Leave not due', hi: 'अदेय अवकाश', k: R('leave not due'), q: R('leave not due|अदेय'), need: 1 },
  { id: 'leave/eol', en: 'Extraordinary leave', hi: 'असाधारण अवकाश', k: R('extra[- ]?ordinary leave'), q: R('\\beol\\b|extra[- ]?ordinary|असाधारण'), need: 1 },
  { id: 'leave/maternity', en: 'Maternity leave', hi: 'मातृत्व / प्रसूति अवकाश', k: R('maternity leave'), q: R('maternity|pregnan|delivery|मातृत्व|प्रसूति'), need: 1 },
  { id: 'leave/abortion', en: 'Miscarriage / abortion leave', hi: 'गर्भपात अवकाश', k: R('miscarriage|abortion'), q: R('abortion|miscarriage|गर्भपात|गर्भस्राव'), need: 1 },
  { id: 'leave/paternity', en: 'Paternity leave', hi: 'पितृत्व अवकाश', k: R('paternity leave'), q: R('paternity|paternal|पितृत्व'), need: 1 },
  { id: 'leave/ccl', en: 'Child care leave (CCL)', hi: 'शिशु देखभाल अवकाश', k: R('child care leave|शिशु देखभाल अवकाश'), q: R('\\bccl\\b|child ?care|शिशु देखभाल|बाल देखभाल'), need: 1 },
  { id: 'leave/adoption', en: 'Child adoption leave', hi: 'दत्तक ग्रहण अवकाश', k: R('adoption leave|child adoption|adopt(ed|ion) (of a )?child'), q: R('adopt|दत्तक|गोद'), need: 1 },
  { id: 'leave/study', en: 'Study leave', hi: 'अध्ययन अवकाश', k: R('study leave|study allowance'), q: R('study leave|study allowance|higher studies|अध्ययन'), need: 1 },
  { id: 'leave/hospital', en: 'Hospital leave', hi: 'अस्पताल अवकाश', k: R('hospital leave'), q: R('hospital leave'), need: 1 },
  { id: 'leave/disability', en: 'Special disability leave', hi: 'विशेष विकलांगता अवकाश', k: R('disability leave'), q: R('disability leave|injur(y|ed) on duty|विकलांगता'), need: 1 },
  { id: 'leave/lpr', en: 'Leave preparatory to retirement', hi: 'सेवानिवृत्ति पूर्व अवकाश', k: R('preparatory to retirement|\\blpr\\b'), q: R('\\blpr\\b|preparatory to retirement'), need: 1 },
  { id: 'leave/quarantine', en: 'Quarantine leave', hi: 'संगरोध अवकाश', k: R('quarantine leave'), q: R('quarantine'), need: 1 },
  { id: 'leave/compensatory', en: 'Compensatory leave', hi: 'प्रतिपूरक अवकाश', k: R('compensatory leave'), q: R('compensatory|\\bcol\\b'), need: 1 },
  { id: 'leave/medical', en: 'Leave on medical certificate', hi: 'चिकित्सा प्रमाणपत्र पर अवकाश', k: R('leave on medical certificate|medical certificate.{0,40}leave|medical board'), q: R('medical (certificate|leave|ground)|sick leave|बीमारी'), need: 2 },
  { id: 'leave/vacation', en: 'Vacation and holidays with leave', hi: 'छुट्टियां / अवकाश संयोजन', k: R('vacation|prefix|suffix|combination of holidays'), q: R('vacation|prefix|suffix|holiday|ग्रीष्मकालीन'), need: 2 },
  { id: 'leave/general', en: 'General conditions (sanction, overstay, recall, account)', hi: 'सामान्य शर्तें', need: 2,
    k: R('overstay|wilful absence|recall(ed)? .{0,30}leave|leave account|competent to grant leave|maximum amount of continuous leave|application for leave|leave salary|return(ed)? from leave'),
    q: R('overstay|wilful absence|absent|recall|leave account|who (can )?sanction|sanction(ing)? authority|leave salary|apply for leave|resign.{0,20}leave') },

  // ---------------- PAY ----------------
  { id: 'pay', home: R('Pay'), en: 'Pay', hi: 'वेतन', k: R('\\bpay\\b|pay matrix|pay scale|pay band'), q: R('\\bpay\\b|salary|वेतन|तनख्वाह'), need: 3, cat: NOT_RTI },
  { id: 'pay/fixation', en: 'Pay fixation', hi: 'वेतन निर्धारण', k: R('fixation of pay|pay (shall|will) be fixed|initial pay|fixed at|pay fixation'), q: R('fixation|fix(ing)? (of )?pay|वेतन निर्धारण'), need: 1, cat: NOT_RTI },
  { id: 'pay/increment', en: 'Annual increment', hi: 'वार्षिक वेतन वृद्धि', k: R('increment'), q: R('increment|वेतन वृद्धि|इंक्रीमेंट'), need: 2, cat: NOT_RTI },
  { id: 'pay/promotion', en: 'Pay on promotion', hi: 'पदोन्नति पर वेतन', k: R('on promotion|promoted to a (higher )?post'), q: R('pay on promotion|promotion pay'), need: 1, cat: R('Pay|General') },
  { id: 'pay/acp', en: 'ACP / MACP', hi: 'सुनिश्चित कैरियर प्रगति', k: R('assured career progression|\\bm?acp\\b'), q: R('\\bm?acp\\b|assured career'), need: 1 },
  { id: 'pay/deputation', en: 'Deputation / foreign service', hi: 'प्रतिनियुक्ति', k: R('deputation|foreign service'), q: R('deputation|foreign service|प्रतिनियुक्ति'), need: 2 },
  { id: 'pay/recovery', en: 'Over-payment and recovery', hi: 'वसूली', k: R('over[- ]?payment|excess payment|recovery of'), q: R('over[- ]?payment|excess payment|recover|वसूली'), need: 1, cat: NOT_RTI },
  { id: 'pay/honorarium', en: 'Honorarium and fee', hi: 'मानदेय', k: R('honorarium|consolidated fund'), q: R('honorarium|मानदेय'), need: 1, cat: R('Allowances|Pay') },

  // ---------------- ALLOWANCES ----------------
  { id: 'allowance', home: R('Allowances'), en: 'Allowances', hi: 'भत्ते', k: R('allowance'), q: R('allowance|भत्ता|भत्ते'), need: 3 },
  { id: 'allowance/da', en: 'Dearness allowance', hi: 'महंगाई भत्ता', k: R('dearness allowance'), q: R('\\bda\\b|dearness|महंगाई'), need: 1 },
  { id: 'allowance/hra', en: 'House rent allowance', hi: 'मकान किराया भत्ता', k: R('house rent allowance'), q: R('\\bhra\\b|house rent|मकान किराया'), need: 1 },
  { id: 'allowance/ltc', en: 'Leave travel concession', hi: 'अवकाश यात्रा रियायत', k: R('leave travel concession|\\bltc\\b'), q: R('\\bltc\\b|leave travel'), need: 1 },
  { id: 'allowance/children', en: 'Children education allowance', hi: 'बाल शिक्षा भत्ता', k: R('children education allowance|hostel subsidy'), q: R('children education|hostel subsidy|बाल शिक्षा'), need: 1 },
  { id: 'allowance/medical', home: R('Medical reimbursement'), en: 'Medical allowance / reimbursement', hi: 'चिकित्सा भत्ता', k: R('medical allowance|medical reimbursement|reimbursement of medical|medical claims?|medical advance|package rates|empanell?ed hospital|fixed medical'), q: R('medical (allowance|reimburse)|चिकित्सा'), need: 1 },
  { id: 'allowance/advance', en: 'Advances (house, vehicle, festival)', hi: 'अग्रिम', k: R('house building advance|(motor|car|scooter|vehicle|computer|festival) advance|advance for (the )?(purchase|construction)'), q: R('house building|vehicle advance|car advance|festival advance|computer advance|गृह निर्माण'), need: 1 },
  { id: 'allowance/other', en: 'Other allowances (conveyance, special, washing)', hi: 'अन्य भत्ते', k: R('conveyance allowance|special allowance|washing allowance|uniform allowance|cash handling|risk allowance|night duty'), q: R('conveyance|special allowance|washing|uniform|cash handling|risk allowance|night duty'), need: 1 },

  // ---------------- TRAVELLING ALLOWANCE ----------------
  { id: 'ta', home: R('TA'), en: 'Travelling allowance', hi: 'यात्रा भत्ता', k: R('travelling allowance|traveling allowance'), q: R('\\bt\\.?a\\b|travelling|traveling|journey|यात्रा'), need: 2 },
  { id: 'ta/tour', en: 'Tour and daily allowance', hi: 'दौरा / दैनिक भत्ता', k: R('daily allowance|on tour'), q: R('tour|daily allowance|दौरा|दैनिक भत्ता'), need: 1 },
  { id: 'ta/transfer', en: 'TA on transfer', hi: 'स्थानांतरण पर यात्रा भत्ता', k: R('transfer grant|on transfer|transportation of personal effects'), q: R('(ta|travelling|allowance).{0,30}transfer|transfer.{0,30}(ta|travelling|allowance)|personal effects'), need: 1, cat: R('TA') },
  { id: 'ta/mode', en: 'Mode and class of travel', hi: 'यात्रा का साधन / श्रेणी', k: R('by air|by rail|by road|mileage allowance|class of accommodation|entitled to travel'), q: R('by air|by rail|train|bus|mileage|class of travel|entitled to travel'), need: 1, cat: R('TA') },
  { id: 'ta/retirement', en: 'TA on retirement', hi: 'सेवानिवृत्ति पर यात्रा भत्ता', k: R('(journey|travel).{0,30}(on|after) retirement'), q: R('(ta|travel|journey).{0,30}retire'), need: 1, cat: R('TA') },

  // ---------------- PROVIDENT FUND ----------------
  { id: 'gpf', home: R('GPF'), en: 'Provident fund (GPF)', hi: 'भविष्य निधि', k: R('provident fund|subscriber|\\bgpf\\b'), q: R('\\bgpf\\b|provident|भविष्य निधि'), need: 2 },
  { id: 'gpf/advance', en: 'Temporary advance from GPF', hi: 'जीपीएफ अग्रिम', k: R('temporary advance|refundable advance|advance from the fund'), q: R('(gpf|provident).{0,30}advance|advance.{0,30}(gpf|provident)|refundable'), need: 1, cat: R('GPF|Aided|Education Code') },
  { id: 'gpf/withdrawal', en: 'Withdrawal from GPF', hi: 'जीपीएफ निकासी', k: R('withdrawal|non[- ]refundable'), q: R('(gpf|provident).{0,30}withdraw|withdraw.{0,30}(gpf|provident)|निकासी'), need: 1, cat: R('GPF|Aided|Education Code') },
  { id: 'gpf/subscription', en: 'Subscription and interest', hi: 'अंशदान और ब्याज', k: R('rate of subscription|subscription|rate of interest'), q: R('(gpf|provident).{0,30}(subscri|interest|rate)|अंशदान'), need: 2, cat: R('GPF|Aided') },
  { id: 'gpf/nomination', en: 'Nomination and final payment', hi: 'नामांकन / अंतिम भुगतान', k: R('nominat|final payment'), q: R('nominat|final payment|नामांकन'), need: 1, cat: R('GPF|Aided') },

  // ---------------- PENSION ----------------
  { id: 'pension', home: R('Pension'), en: 'Pension and retirement', hi: 'पेंशन / सेवानिवृत्ति', k: R('pension'), q: R('pension|retire|पेंशन|सेवानिवृत्ति|रिटायर'), need: 3 },
  { id: 'pension/qualifying', en: 'Qualifying service', hi: 'अर्हक सेवा', k: R('qualifying service'), q: R('qualifying service|अर्हक'), need: 1 },
  { id: 'pension/kinds', en: 'Kinds of pension (superannuation, VRS, invalid)', hi: 'पेंशन के प्रकार', k: R('superannuation|voluntary(ly)? retire|invalid pension|compensation pension|retiring pension|compulsory retirement pension'), q: R('superannuation|voluntary retire|\\bvrs\\b|invalid pension|compensation pension|retiring pension|स्वैच्छिक'), need: 1 },
  { id: 'pension/commutation', en: 'Commutation of pension', hi: 'पेंशन का संराशीकरण', k: R('commutation|commuted (value|portion)'), q: R('commutation|commute (my |the |of )?pension|commuted (value|portion)|संराशीकरण'), need: 1, cat: R('Pension|Aided') },
  { id: 'pension/gratuity', en: 'Gratuity', hi: 'उपदान / ग्रेच्युटी', k: R('gratuity'), q: R('gratuity|ग्रेच्युटी|उपदान'), need: 1 },
  { id: 'pension/family', en: 'Family pension', hi: 'पारिवारिक पेंशन', k: R('family pension'), q: R('family pension|पारिवारिक पेंशन|परिवार पेंशन|widow'), need: 1 },
  { id: 'pension/amount', en: 'Amount of pension and emoluments', hi: 'पेंशन की राशि', k: R('amount of pension|emoluments|average emoluments|calculation of pension'), q: R('amount of pension|calculat|how much pension|emolument'), need: 2, cat: R('Pension|Aided') },
  { id: 'pension/process', en: 'Pension case, sanction and delay', hi: 'पेंशन मामला / विलंब', k: R('pension (case|papers)|pension payment order|\\bppo\\b|delay(ed)? (in )?payment|interest on delayed'), q: R('pension (case|papers)|\\bppo\\b|delay'), need: 1, cat: R('Pension|Aided') },
  { id: 'pension/nps', en: 'New pension scheme (NPS)', hi: 'नई पेंशन योजना', k: R('new pension scheme|defined contributory|national pension system|\\bnps\\b|contributory pension'), q: R('\\bnps\\b|new pension|contributory pension|national pension'), need: 1 },

  // ---------------- DISCIPLINE ----------------
  { id: 'discipline', home: R('Punishment'), en: 'Discipline, penalties and appeals', hi: 'अनुशासन, दंड, अपील', k: R('penalt|disciplinary|punishment'), q: R('penalt|punish|disciplin|दंड|सजा|अनुशासन'), need: 2, cat: NOT_RTI },
  { id: 'discipline/major', en: 'Major penalties', hi: 'बड़ी शास्तियां / दंड', need: 1, cat: NOT_RTI,
    k: R('major penalt|dismissal from service|removal from service|reduction to a lower (time[- ]?scale|grade|post|stage)'),
    q: R('major (penalt|punish)|dismiss|removal from service|बड़ी (सजा|शास्ति)|बड़े दंड|दीर्घ शास्ति') },
  { id: 'discipline/minor', en: 'Minor penalties', hi: 'छोटी शास्तियां / दंड', need: 1, cat: NOT_RTI,
    k: R('minor penalt|censure|withholding of (increments|promotion)'), q: R('minor (penalt|punish)|censure|warning|छोटी (सजा|शास्ति)|लघु शास्ति') },
  { id: 'discipline/suspension', en: 'Suspension and subsistence allowance', hi: 'निलंबन / निर्वाह भत्ता', k: R('suspension|subsistence allowance|deemed to have been placed under suspension'), q: R('suspen|subsistence|निलंबन|निर्वाह भत्ता'), need: 2, cat: NOT_RTI },
  { id: 'discipline/inquiry', en: 'Inquiry and charge-sheet', hi: 'जांच / आरोप पत्र', k: R('inquiring authority|enquiry officer|inquiry officer|charge[- ]?sheet|articles of charge|statement of imputation'), q: R('inquiry|enquiry|charge[- ]?sheet|show cause|जांच|आरोप पत्र|कारण बताओ'), need: 1, cat: NOT_RTI },
  { id: 'discipline/appeal', en: 'Appeal, revision and review', hi: 'अपील / पुनरीक्षण', k: R('appellate authority|right of appeal|period of limitation|revision|review'), q: R('appeal|revision|review|अपील|पुनरीक्षण'), need: 2, cat: R('Punishment|General|School Education Rules|Service rules|Law') },

  // ---------------- CONDUCT ----------------
  { id: 'conduct', home: R('Conduct'), en: 'Conduct rules', hi: 'आचरण नियम', k: R('conduct|misconduct'), q: R('conduct|आचरण'), need: 2, cat: R('Conduct') },
  { id: 'conduct/gifts', en: 'Gifts and dowry', hi: 'उपहार / दहेज', k: R('\\bgifts?\\b|dowry'), q: R('gift|dowry|उपहार|तोहफा|दहेज'), need: 1, cat: R('Conduct') },
  { id: 'conduct/politics', en: 'Politics, strikes, associations, media', hi: 'राजनीति / हड़ताल / मीडिया', k: R('politic|election|strike|demonstration|association|press|media|criticism of government'), q: R('politic|election|strike|demonstration|union|association|media|press|social media|criticis|राजनीति|चुनाव|हड़ताल'), need: 1, cat: R('Conduct') },
  { id: 'conduct/property', en: 'Property returns and investments', hi: 'संपत्ति / निवेश', k: R('immovable property|movable property|valuable property|investment|lending|borrowing|indebtedness'), q: R('property|investment|loan|lending|borrow|संपत्ति'), need: 1, cat: R('Conduct') },
  { id: 'conduct/business', en: 'Private trade, business and outside work', hi: 'निजी व्यापार / अन्य कार्य', k: R('private trade|employment|business|tuition'), q: R('private (trade|business|job|work)|business|tuition|part[- ]time'), need: 1, cat: R('Conduct') },
  { id: 'conduct/misconduct', en: 'Misconduct, harassment, marriage, intoxication', hi: 'कदाचार', k: R('misconduct|sexual harassment|bigamous|intoxicating|near relatives|child labour'), q: R('misconduct|harass|second marriage|bigam|alcohol|drink|relative|child labour|कदाचार'), need: 1, cat: R('Conduct') },

  // ---------------- SERVICE CONDITIONS ----------------
  { id: 'service', home: R('General'), en: 'Service conditions', hi: 'सेवा शर्तें', k: R('government employee|service'), q: R('service (condition|matter)|सेवा शर्त'), need: 4, cat: R('General|Service rules|Law') },
  { id: 'service/probation', en: 'Probation, confirmation and lien', hi: 'परिवीक्षा / स्थायीकरण', k: R('probation|confirm(ation|ed)|\\blien\\b'), q: R('probation|confirm|lien|परिवीक्षा|स्थायी'), need: 2, cat: NOT_RTI },
  { id: 'service/entry', en: 'Age, medical fitness and entry', hi: 'आयु / चिकित्सा फिटनेस', k: R('age (limit|for entry)|date of birth|medical (certificate of )?fitness|medical examination|upper age'), q: R('age limit|date of birth|\\bdob\\b|medical (fitness|exam)|आयु सीमा|जन्म तिथि'), need: 1, cat: NOT_RTI },
  { id: 'service/servicebook', en: 'Service book', hi: 'सेवा पुस्तिका', k: R('service book'), q: R('service book|service record|सेवा पुस्तिका'), need: 1 },
  { id: 'service/joining', en: 'Joining time and charge of office', hi: 'कार्यग्रहण अवधि / कार्यभार', k: R('joining time|charge of (the )?office|handing over|taking over'), q: R('joining time|join(ing)? (period|days)|charge of office|handing over|taking over|कार्यग्रहण|कार्यभार'), need: 1 },
  { id: 'service/transfer', en: 'Transfers', hi: 'स्थानांतरण / तबादला', k: R('\\btransfer(red)?\\b'), q: R('transfer|स्थानांतरण|तबादला'), need: 2, cat: R('General|Service rules|School Education Rules|Law|Education Code') },
  { id: 'service/retirement', en: 'Retirement age, resignation', hi: 'सेवानिवृत्ति आयु / त्यागपत्र', k: R('age of (superannuation|retirement)|attains the age of|resign(ation)?'), q: R('retirement age|age of retirement|resign|त्यागपत्र|इस्तीफा'), need: 1, cat: NOT_RTI },
  { id: 'service/seniority', en: 'Seniority and promotion', hi: 'वरिष्ठता / पदोन्नति', k: R('seniority|promotion'), q: R('seniority|promotion|वरिष्ठता|पदोन्नति'), need: 2, cat: R('General|Service rules|Law|School Education Rules') },

  // ---------------- RECRUITMENT ----------------
  { id: 'recruitment', home: R('Service rules|Law'), en: 'Recruitment and appointment', hi: 'भर्ती / नियुक्ति', k: R('recruitment|appointment|appointing authority'), q: R('recruit|appoint|भर्ती|नियुक्ति'), need: 2, cat: NOT_RTI },
  { id: 'recruitment/qualification', en: 'Qualifications and eligibility', hi: 'योग्यता / पात्रता', k: R('qualification|eligib|experience'), q: R('qualification|eligib|experience|योग्यता|पात्रता'), need: 2, cat: R('Service rules|Law|School Education Rules|General|RTE') },
  { id: 'recruitment/method', en: 'Method of recruitment', hi: 'भर्ती की विधि', k: R('method of recruitment|direct recruitment|by promotion|by transfer'), q: R('method of recruitment|direct recruitment|by promotion|सीधी भर्ती'), need: 1 },
  { id: 'recruitment/compassionate', en: 'Compassionate appointment', hi: 'अनुकंपा नियुक्ति', k: R('compassionate'), q: R('compassionate|अनुकंपा'), need: 1 },
  { id: 'recruitment/reservation', en: 'Reservation', hi: 'आरक्षण', k: R('reservation|scheduled castes?|backward class'), q: R('reservation|quota|\\bsc\\b|\\bbc\\b|scheduled caste|backward|आरक्षण'), need: 1, cat: NOT_RTI },

  // ---------------- SCHOOL EDUCATION ACT AND RULES ----------------
  { id: 'school', home: R('School Education'), en: 'School Education Act and Rules', hi: 'विद्यालय शिक्षा अधिनियम / नियम', k: R('school'), q: R('school|विद्यालय|स्कूल'), need: 3, cat: R('School Education|School norms|Aided|Service rules') },
  { id: 'school/recognition', en: 'Recognition and opening of schools', hi: 'मान्यता', k: R('recogni[sz]|affiliation|permission to (open|start)|opening of'), q: R('recogni[sz]|affiliation|open(ing)? (a )?(new )?school|मान्यता'), need: 1, cat: R('School Education|School norms|Education Code|RTE') },
  { id: 'school/fee', en: 'Fee and funds', hi: 'शुल्क / फीस', k: R('\\bfees?\\b|fund'), q: R('\\bfees?\\b|fund|शुल्क|फीस'), need: 2, cat: R('School Education|Education Code') },
  { id: 'school/admission', en: 'Admission and school leaving', hi: 'प्रवेश / दाखिला', k: R('admission|school leaving certificate|transfer certificate'), q: R('admission|leaving certificate|transfer certificate|\\btc\\b|प्रवेश|दाखिला'), need: 1, cat: R('School Education|Education Code') },
  { id: 'school/management', en: 'Managing committee', hi: 'प्रबंध समिति', k: R('managing committee|management committee|manager'), q: R('managing committee|management|manager|प्रबंध'), need: 2, cat: R('School Education|Education Code') },
  { id: 'school/employees', en: 'School employees and teachers', hi: 'विद्यालय कर्मचारी / शिक्षक', k: R('teachers?|employees|staff|head of (the )?school|headmaster|principal'), q: R('teacher|staff|employee|principal|headmaster|शिक्षक|अध्यापक|कर्मचारी'), need: 3, cat: R('School Education|Service rules|Aided') },
  { id: 'school/aid', en: 'Aided schools and grant', hi: 'सहायता प्राप्त विद्यालय', k: R('aided school|grant[- ]in[- ]aid|aid'), q: R('aided|grant[- ]in[- ]aid|सहायता'), need: 2, cat: R('School Education|Aided') },
  { id: 'school/norms', en: 'Upgradation and norms', hi: 'उन्नयन / मानदंड', k: R('upgrad|norms|enrolment'), q: R('upgrad|norms|enrol|उन्नयन'), need: 1, cat: R('School norms|School Education') },

  // ---------------- EDUCATION CODE ----------------
  { id: 'educode', home: R('Education Code'), en: 'Haryana Education Code', hi: 'हरियाणा शिक्षा संहिता', k: R('.'), q: R('education code|शिक्षा संहिता'), need: 1, cat: R('Education Code') },
  { id: 'educode/grant', en: 'Grant-in-aid', hi: 'अनुदान', k: R('grant[- ]in[- ]aid|grants?'), q: R('grant'), need: 2, cat: R('Education Code') },
  { id: 'educode/fee', en: 'Fees, scholarships and stipends', hi: 'शुल्क / छात्रवृत्ति', k: R('\\bfees?\\b|scholarship|stipend|concession'), q: R('scholarship|stipend|concession|छात्रवृत्ति'), need: 1, cat: R('Education Code') },
  { id: 'educode/recognition', en: 'Recognition', hi: 'मान्यता', k: R('recogni[sz]'), q: R('recogni[sz]'), need: 1, cat: R('Education Code') },
  { id: 'educode/school', en: 'School working, holidays, discipline', hi: 'विद्यालय संचालन / अवकाश', k: R('holiday|vacation|school hours|discipline|attendance|examination|promotion'), q: R('holiday|vacation|school hours|discipline|attendance|exam'), need: 1, cat: R('Education Code') },
  { id: 'educode/staff', en: 'Teachers and staff', hi: 'शिक्षक / स्टाफ', k: R('teachers?|headmaster|staff'), q: R('teacher|headmaster|staff'), need: 2, cat: R('Education Code') },
  { id: 'educode/accounts', en: 'Accounts, funds and audit', hi: 'लेखा / निधि', k: R('accounts?|fund|audit|provident'), q: R('account|fund|audit'), need: 2, cat: R('Education Code') },

  // ---------------- RTE ----------------
  { id: 'rte', home: R('RTE'), en: 'Right to Education (RTE)', hi: 'शिक्षा का अधिकार', k: R('child|school'), q: R('\\brte\\b|right to (free )?education|शिक्षा का अधिकार'), need: 1, cat: R('RTE') },
  { id: 'rte/quota', en: '25% seats for weaker sections', hi: '25% आरक्षित सीटें', k: R('(25|twenty[- ]five) ?(per ?cent|%)|weaker section|disadvantaged group|12 ?\\(1\\) ?\\(c\\)|134[- ]?a'), q: R('25 ?(%|per ?cent)|twenty[- ]five|weaker section|disadvantaged|ews|134[- ]?a|12 ?\\(1\\)'), need: 1, cat: R('RTE|School Education') },
  { id: 'rte/admission', en: 'Admission, age proof, no screening', hi: 'प्रवेश / आयु प्रमाण', k: R('admission|proof of age|screening|capitation'), q: R('admission|age proof|screening|capitation|donation'), need: 1, cat: R('RTE') },
  { id: 'rte/smc', en: 'School Management Committee', hi: 'विद्यालय प्रबंधन समिति', k: R('school management committee|\\bsmc\\b'), q: R('\\bsmc\\b|school management committee'), need: 1, cat: R('RTE') },
  { id: 'rte/norms', en: 'Norms, neighbourhood, teacher ratio', hi: 'मानदंड / पड़ोस', k: R('pupil[- ]teacher ratio|norms and standards|neighbourhood|kilomet'), q: R('teacher ratio|\\bptr\\b|norms|neighbourhood|distance|km'), need: 1, cat: R('RTE') },
  { id: 'rte/reimbursement', en: 'Reimbursement to private schools', hi: 'प्रतिपूर्ति', k: R('reimburse'), q: R('reimburse|प्रतिपूर्ति'), need: 1, cat: R('RTE') },

  // ---------------- RTI ----------------
  { id: 'rti', home: R('RTI'), en: 'Right to Information (RTI)', hi: 'सूचना का अधिकार', k: R('information'), q: R('\\brti\\b|right to information|information officer|\\bs?pio\\b|सूचना का अधिकार|लोक सूचना'), need: 1, cat: R('RTI') },
  { id: 'rti/request', ctx: true, en: 'Application and fee', hi: 'आवेदन / शुल्क', k: R('request for (obtaining )?information|\\bfees?\\b|below the poverty line|application fee'), q: R('(rti|information).{0,30}(fee|apply|application)|how to (apply|file)|bpl|शुल्क|आवेदन'), need: 1, cat: R('RTI') },
  { id: 'rti/time', ctx: true, en: 'Time limit for reply', hi: 'उत्तर की समय सीमा', k: R('thirty days|forty[- ]eight hours|within .{0,20}days'), q: R('time limit|how many days|within|days|reply|respond|समय सीमा|दिन'), need: 1, cat: R('RTI') },
  { id: 'rti/pio', ctx: true, en: 'Public Information Officer', hi: 'लोक सूचना अधिकारी', k: R('public information officer'), q: R('\\bs?pio\\b|information officer|लोक सूचना अधिकारी'), need: 2, cat: R('RTI') },
  { id: 'rti/exemption', ctx: true, en: 'Exemptions and third party', hi: 'छूट / तृतीय पक्ष', k: R('exempt|third party|no obligation|not be obliged'), q: R('exempt|third party|refus|deny|छूट'), need: 1, cat: R('RTI') },
  { id: 'rti/appeal', ctx: true, en: 'Appeal, complaint and penalty', hi: 'अपील / शिकायत / दंड', k: R('appeal|complaint|information commission|penalt'), q: R('appeal|complaint|commission|penalt|अपील|शिकायत'), need: 2, cat: R('RTI') },
];

export const topOf = (id) => id.split('/')[0];
export const BY_ID = new Map(TAX.map(n => [n.id, n]));
export const depth = (id) => id.split('/').length;
export const parentOf = (id) => id.includes('/') ? id.slice(0, id.lastIndexOf('/')) : null;
export const childrenOf = (id) => TAX.filter(n => parentOf(n.id) === id);
export const pathLabel = (id) => { const p = []; for (let x = id; x; x = parentOf(x)) p.unshift(BY_ID.get(x).en); return p.join(' › '); };

function count(re, text) {
  const g = new RegExp(re.source, 'gi'); let n = 0;
  while (g.exec(text) && n < 20) n++;
  return n;
}

// File one passage. Returns [[id, weight 1..100], ...] for the most specific nodes that fit.
// Contents / index pages list many rule titles; they are filed with low weight so the rule itself ranks above them.
export function isContents(text) {
  const titles = (text.match(/(?:^|\s)\d{1,3}[A-Z]?\.?\s+[A-Z][A-Za-z ,'()\/-]{3,80}?(?=\s+\d{1,3}[A-Z]?\.?\s+[A-Z])/g) || []).length;
  return titles >= 6 && (text.match(/[—─]/g) || []).length < 3;
}

export function tagPassage(text, doc) {
  const low = text.toLowerCase();
  const toc = isContents(text);
  const dc = (doc.cat || '') + ' | ' + (doc.title || '');
  const hit = new Map();
  for (const n of TAX) {
    if (n.cat && !n.cat.test(dc)) continue;
    const c = count(n.k, low);
    if (c >= (n.need || 2)) hit.set(n.id, c);
  }
  // A sub-category counts only if its parent topic also fits (or it is very specific: need 1 and 2+ hits).
  const out = [];
  for (const [id, c] of hit) {
    const p = parentOf(id);
    if (p && !hit.has(p) && !(c >= 2 && (BY_ID.get(id).need || 2) === 1)) continue;
    const hasChild = [...hit.keys()].some(k => parentOf(k) === id);
    if (hasChild) continue;                                   // keep the most specific level only
    out.push([id, toc ? 10 : Math.min(100, 30 + c * 20)]);
  }
  out.sort((a, b) => b[1] - a[1]);
  return out.slice(0, 4);
}

// Read the question. Returns the most specific nodes it names, most specific first.
export function detectTopics(q) {
  const low = q.toLowerCase();
  const hit = new Set();
  for (const n of TAX) if ((n.q && n.q.test(low)) || n.k.source !== '.' && depth(n.id) > 1 && n.k.test(low)) hit.add(n.id);
  // a category needs its parent named, unless the category words are unambiguous
  const keep = [...hit].filter(id => {
    const p = parentOf(id);
    if (!p || hit.has(p)) return true;
    if (BY_ID.get(id).ctx) return false;
    return depth(id) === 2 || hit.has(parentOf(p)) || BY_ID.get(id).need === 1;
  }).filter(id => depth(id) === 1 || !id.startsWith('leave/casual/') || hit.has('leave/casual') || hit.has('leave'));
  const leaves = keep.filter(id => !keep.some(k => k !== id && k.startsWith(id + '/')));
  // most specific first; on a tie, the topic named by the longer phrase ("education code" beats "school")
  const named = (id) => { const m = low.match(BY_ID.get(id.split('/')[0]).q); return m ? m[0].length : 0; };
  leaves.sort((a, b) => depth(b) - depth(a) || named(b) - named(a));
  return leaves.slice(0, 3);
}
