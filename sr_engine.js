/**
 * =============================================================================
 * QUANTUM TITAN WEB v10.0 — 100% BINARY OPTIONS 3-SCHOOL SNIPER MATRIX (3/3)
 * المحرك الميكانيكي الرياضي المتطور بثلاث مدارس (Murphy+CMT + Bulkowski + Nison/Brooks)
 * =============================================================================
 * 100% Binary Options ONLY. Every valid chart produces decisive BUY or SELL
 * for all 3 schools (zero NEUTRAL inside schools); 3/3 agreement triggers CALL/PUT.
 * =============================================================================
 */

const SNIPER_MATRIX_RULES = {
  SNIPER_BUY_3_OF_3: {
    matrix_state: "شراء + شراء + شراء (3/3)",
    book: "Murphy & CMT (S1) + Thomas Bulkowski (S2) + Steve Nison & Al Brooks (S3)",
    author: "Murphy / Bulkowski / Nison & Brooks",
    pattern_ar: "صفقة قناص صعودية (3/3) — تطابق الدعم والكسر وتوقع شمعة مقبلة خضراء",
    rule_summary: "تطابق ثلاثي كامل: دعم/تبادل أدوار (ميرفي) + تأكيد اختراق/إعادة اختبار (بولكوفسكي) + زخم إغلاق صعودي للشمعة المقبلة الخضراء (نيسون وبروكس).",
    entry_rule: "دخول صعود فوري (CALL) للشمعة المقبلة باكتمال شرط مصفوفة القناص 3/3."
  },
  SNIPER_SELL_3_OF_3: {
    matrix_state: "بيع + بيع + بيع (3/3)",
    book: "Murphy & CMT (S1) + Thomas Bulkowski (S2) + Steve Nison & Al Brooks (S3)",
    author: "Murphy / Bulkowski / Nison & Brooks",
    pattern_ar: "صفقة قناص هبوطية (3/3) — تطابق المقاومة والكسر وتوقع شمعة مقبلة حمراء",
    rule_summary: "تطابق ثلاثي كامل: رفض مقاومة/تبادل أدوار (ميرفي) + تأكيد كسر/سحب عكسي (بولكوفسكي) + زخم إغلاق هبوطي للشمعة المقبلة الحمراء (نيسون وبروكس).",
    entry_rule: "دخول هبوط فوري (PUT) للشمعة المقبلة باكتمال شرط مصفوفة القناص 3/3."
  },
  SNIPER_CONFLICT_WAIT: {
    matrix_state: "تعارض المدارس الثلاث (WAIT)",
    book: "مصفوفة القناص 3/3 — بروتوكول حماية رأس المال",
    author: "Sniper Matrix 3/3 Guard",
    pattern_ar: "تعارض بين المدارس الثلاث (WAIT)",
    rule_summary: "لم تتفق المدارس الثلاث على نفس الاتجاه — يُمنع الدخول لحماية رأس المال في الخيارات الثنائية.",
    entry_rule: "انتظار (WAIT): لا تدخل أي صفقة إلا عند اتفاق المدارس الثلاث 3/3."
  },
  SNIPER_PROTECTION_WAIT: {
    matrix_state: "فلتر الحماية (WAIT)",
    book: "مصفوفة القناص 3/3 — درع الحماية",
    author: "Protection Shield",
    pattern_ar: "تفعيل فلتر الحماية (WAIT)",
    rule_summary: "الصورة لا تحتوي على شارت شموع يابانية صالح للتداول.",
    entry_rule: "انتظار (WAIT): يرجى رفع لقطة شارت تداول حقيقية."
  }
};

function rgbToHsvOpenCV(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h / 2, max === 0 ? 0 : (d / max) * 255, max * 255];
}

function median(arr) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

function percentile(arr, p) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.floor((p / 100) * (s.length - 1))))];
}

function clusterZones(pointsY, zoneTol) {
  if (!pointsY.length) return [];
  const pts = [...pointsY].sort((a, b) => a - b);
  const clusters = [[pts[0]]];
  for (let i = 1; i < pts.length; i++) {
    const avg = clusters[clusters.length - 1].reduce((a, b) => a + b, 0) / clusters[clusters.length - 1].length;
    if (Math.abs(pts[i] - avg) <= zoneTol) clusters[clusters.length - 1].push(pts[i]);
    else clusters.push([pts[i]]);
  }
  return clusters
    .map(cl => [Math.round(cl.reduce((a, b) => a + b, 0) / cl.length), cl.length])
    .sort((a, b) => b[1] - a[1]);
}

function computeTrendline(pivots, isAsc, w, h) {
  if (!pivots || pivots.length < 2) return null;
  const p1 = pivots[0], p2 = pivots[pivots.length - 1];
  if (Math.abs(p2.x - p1.x) < w * 0.12) return null;
  // In screen coords, smaller Y = higher price. Ascending trendline has p2.y < p1.y.
  if (isAsc && p2.y >= p1.y) return null;
  if (!isAsc && p2.y <= p1.y) return null;
  const slope = (p2.y - p1.y) / (p2.x - p1.x);
  const xEnd = Math.min(Math.round(w * 0.92), p2.x + Math.round(w * 0.08));
  const yEnd = Math.max(25, Math.min(h - 25, Math.round(p1.y + slope * (xEnd - p1.x))));
  return { x1: p1.x, y1: p1.y, x2: xEnd, y2: yEnd };
}

function analyzePixelBufferSR(rgbaData, w, h, mode = "binary") {
  mode = "binary"; // 100% Binary Options ONLY
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (w < 100 || h < 80) {
    return { is_valid_chart: false, mode, signal: "WAIT", confidence: 0, reason: "أبعاد الصورة صغيرة جداً." };
  }

  const maxCw = Math.max(12, Math.floor(w * 0.06));
  const rawFragments = [];
  const maskGreen = new Uint8Array(w * h);
  const maskRed = new Uint8Array(w * h);

  for (let x = 0; x < w; x++) {
    let gRun = -1, rRun = -1;
    for (let y = 0; y <= h; y++) {
      let isG = false, isR = false;
      if (y < h) {
        const idx = (y * w + x) * 4;
        const [hv, sv, vv] = rgbToHsvOpenCV(rgbaData[idx], rgbaData[idx + 1], rgbaData[idx + 2]);
        if (sv >= 70 && vv >= 60) {
          if (hv >= 35 && hv <= 85) { isG = true; maskGreen[y * w + x] = 1; }
          else if (hv <= 14 || hv >= 166) { isR = true; maskRed[y * w + x] = 1; }
        }
      }
      if (isG && gRun === -1) gRun = y;
      else if (!isG && gRun !== -1) {
        if (y - gRun >= 6 && y - gRun <= h * 0.80) rawFragments.push({ type: "GREEN", x, y: gRun, cw: 1, ch: y - gRun });
        gRun = -1;
      }
      if (isR && rRun === -1) rRun = y;
      else if (!isR && rRun !== -1) {
        if (y - rRun >= 6 && y - rRun <= h * 0.80) rawFragments.push({ type: "RED", x, y: rRun, cw: 1, ch: y - rRun });
        rRun = -1;
      }
    }
  }

  if (rawFragments.length < 15) {
    return { is_valid_chart: false, mode, signal: "WAIT", confidence: 0, reason: "الصورة لا تحتوي على عدد كافٍ من الشموع اليابانية." };
  }

  rawFragments.sort((a, b) => a.x - b.x);
  const merged = [];
  for (const f of rawFragments) {
    const last = merged[merged.length - 1];
    if (last && Math.abs((f.x + f.cw / 2) - (last.x + last.cw / 2)) <= 5) {
      const minY = Math.min(f.y, last.y), maxY = Math.max(f.y + f.ch, last.y + last.ch);
      const minX = Math.min(f.x, last.x), maxX = Math.max(f.x + f.cw, last.x + last.cw);
      if ((maxX - minX) <= maxCw) {
        last.x = minX; last.y = minY; last.cw = maxX - minX; last.ch = maxY - minY;
        if (f.type === "GREEN") last.gScore += f.ch; else last.rScore += f.ch;
        last.type = last.gScore >= last.rScore ? "GREEN" : "RED";
        continue;
      }
    }
    merged.push({ type: f.type, x: f.x, y: f.y, cw: f.cw, ch: f.ch, gScore: f.type === "GREEN" ? f.ch : 0, rScore: f.type === "RED" ? f.ch : 0 });
  }

  const candlesAll = [];
  for (const box of merged) {
    if (box.cw < 2 || box.ch < 6) continue;
    const mask = box.type === "GREEN" ? maskGreen : maskRed;
    const rowCounts = new Array(box.ch).fill(0);
    let maxRowW = 0;
    for (let ry = 0; ry < box.ch; ry++) {
      let cnt = 0;
      for (let rx = 0; rx < box.cw; rx++) if (mask[(box.y + ry) * w + (box.x + rx)]) cnt++;
      rowCounts[ry] = cnt;
      if (cnt > maxRowW) maxRowW = cnt;
    }
    const thresh = Math.max(2, Math.floor(maxRowW * 0.55));
    let bTopRel = -1, bBotRel = -1;
    for (let ry = 0; ry < box.ch; ry++) {
      if (rowCounts[ry] >= thresh) { if (bTopRel === -1) bTopRel = ry; bBotRel = ry; }
    }
    if (bTopRel === -1) { bTopRel = Math.floor(box.ch * 0.25); bBotRel = Math.floor(box.ch * 0.75); }
    const bodyTopY = box.y + bTopRel, bodyBotY = box.y + bBotRel;
    candlesAll.push({
      type: box.type, x: box.x, centerX: box.x + Math.floor(box.cw / 2), width: box.cw,
      highY: box.y, lowY: box.y + box.ch,
      openY: box.type === "GREEN" ? bodyBotY : bodyTopY,
      closeY: box.type === "GREEN" ? bodyTopY : bodyBotY,
      bodyTopY, bodyBotY, bodyH: Math.max(1, bodyBotY - bodyTopY),
      upperWick: Math.max(0, bodyTopY - box.y), lowerWick: Math.max(0, (box.y + box.ch) - bodyBotY),
      totalH: Math.max(1, box.ch)
    });
  }

  if (candlesAll.length < 10) return { is_valid_chart: false, mode, signal: "WAIT", confidence: 0, reason: "الصورة لا تحتوي على شموع يابانية واضحة." };

  const maxGap = Math.max(35, Math.floor(w * 0.055));
  const chains = [];
  let curr = [candlesAll[0]];
  for (let i = 1; i < candlesAll.length; i++) {
    if ((candlesAll[i].centerX - candlesAll[i - 1].centerX) <= maxGap) curr.push(candlesAll[i]);
    else { chains.push(curr); curr = [candlesAll[i]]; }
  }
  chains.push(curr);
  const candles = chains.reduce((a, b) => (b.length > a.length ? b : a), []);
  const numCandles = candles.length;
  if (numCandles < 10) return { is_valid_chart: false, mode, signal: "WAIT", confidence: 0, reason: "التكوينات اللونية لا تشكل سلسلة شموع متصلة." };

  const greens = candles.filter(c => c.type === "GREEN").length;
  const reds = candles.filter(c => c.type === "RED").length;
  if (greens < 2 || reds < 2) return { is_valid_chart: false, mode, signal: "WAIT", confidence: 0, reason: "غياب التوازن الطبيعي للشموع الصاعدة والهابطة." };
  if ((candles[numCandles - 1].centerX - candles[0].centerX) / w < 0.24) return { is_valid_chart: false, mode, signal: "WAIT", confidence: 0, reason: "العناصر متجمعة في مساحة ضيقة." };

  const atrPx = Math.max(8.0, median(candles.map(c => c.totalH)));
  const prior = candles.slice(0, -1);
  const pivHighs = [], pivLows = [];
  const k = prior.length >= 16 ? 2 : 1;
  for (let i = k; i < prior.length - k; i++) {
    let isH = true, isL = true;
    for (let j = 1; j <= k; j++) {
      if (prior[i].highY > prior[i - j].highY || prior[i].highY > prior[i + j].highY) isH = false;
      if (prior[i].lowY < prior[i - j].lowY || prior[i].lowY < prior[i + j].lowY) isL = false;
    }
    if (isH) pivHighs.push({ i, x: prior[i].centerX, y: prior[i].highY });
    if (isL) pivLows.push({ i, x: prior[i].centerX, y: prior[i].lowY });
  }
  if (!pivHighs.length) {
    let bi = 0; for (let i = 1; i < prior.length; i++) if (prior[i].highY < prior[bi].highY) bi = i;
    pivHighs.push({ i: bi, x: prior[bi].centerX, y: prior[bi].highY });
  }
  if (!pivLows.length) {
    let bi = 0; for (let i = 1; i < prior.length; i++) if (prior[i].lowY > prior[bi].lowY) bi = i;
    pivLows.push({ i: bi, x: prior[bi].centerX, y: prior[bi].lowY });
  }

  const cLast = candles[numCandles - 1];
  const cPrev = candles[numCandles - 2];
  const cPrev2 = numCandles >= 3 ? candles[numCandles - 3] : cPrev;
  const currY = cLast.closeY;
  const zoneTol = Math.max(7.0, atrPx * 0.75);
  const resZones = clusterZones(pivHighs.map(p => p.y), zoneTol);
  const supZones = clusterZones(pivLows.map(p => p.y), zoneTol);
  const histSlice = numCandles > 14 ? candles.slice(0, -4) : prior;
  const majorResY = Math.round(percentile(histSlice.map(c => c.highY), 4));
  const majorSupY = Math.round(percentile(histSlice.map(c => c.lowY), 96));

  const resAbove = resZones.filter(z => z[0] <= currY + atrPx * 0.45);
  const supBelow = supZones.filter(z => z[0] >= currY - atrPx * 0.45);
  const [nearResY, resTouches] = resAbove.length ? resAbove.reduce((a, b) => (b[0] > a[0] ? b : a)) : [majorResY, 1];
  const [nearSupY, supTouches] = supBelow.length ? supBelow.reduce((a, b) => (b[0] < a[0] ? b : a)) : [majorSupY, 1];

  const flippedSups = resZones.filter(z => z[0] > currY + atrPx * 0.1 && (z[0] - currY) <= atrPx * 1.4);
  const flippedRess = supZones.filter(z => z[0] < currY - atrPx * 0.1 && (currY - z[0]) <= atrPx * 1.4);
  const distSup = Math.abs(nearSupY - currY) / atrPx;
  const distRes = Math.abs(currY - nearResY) / atrPx;

  // Objective diagonal trendlines
  const ascTL = computeTrendline(pivLows, true, w, h);
  const descTL = computeTrendline(pivHighs, false, w, h);

  // =========================================================================
  // SCHOOL 1 (Murphy & CMT): S&R Proximity, Polarity Flip & Structure (BUY/SELL)
  // =========================================================================
  let s1Sig, s1Reason;
  if (currY < majorResY - atrPx * 0.30) {
    s1Sig = "BUY"; s1Reason = `تبادل أدوار صاعد / اختراق سقف المقاومة الرئيسية (${majorResY}px).`;
  } else if (currY > majorSupY + atrPx * 0.30) {
    s1Sig = "SELL"; s1Reason = `تبادل أدوار هابط / كسر أرضية الدعم الرئيسية (${majorSupY}px).`;
  } else if (flippedSups.length && cLast.type === "GREEN") {
    s1Sig = "BUY"; s1Reason = `قانون تبادل الأدوار (Polarity Flip): مقاومة مكسورة (${flippedSups[0][0]}px) تحولت لدعم.`;
  } else if (flippedRess.length && cLast.type === "RED") {
    s1Sig = "SELL"; s1Reason = `قانون تبادل الأدوار (Polarity Flip): دعم مكسور (${flippedRess[0][0]}px) تحول لمقاومة.`;
  } else if (distSup <= 1.05 && (cLast.type === "GREEN" || cLast.lowerWick >= cLast.bodyH)) {
    s1Sig = "BUY"; s1Reason = `ارتكاز صاعد على منطقة دعم (${nearSupY}px بـ ${supTouches} لمسات).`;
  } else if (distRes <= 1.05 && (cLast.type === "RED" || cLast.upperWick >= cLast.bodyH)) {
    s1Sig = "SELL"; s1Reason = `رفض من منطقة مقاومة (${nearResY}px بـ ${resTouches} لمسات).`;
  } else {
    // Decisive structural balance (no NEUTRAL): compare distance to Support/Resistance + slope
    const midY = (nearResY + nearSupY) / 2;
    const macroRising = cLast.closeY < candles[Math.max(0, numCandles - 8)].closeY;
    if (currY >= midY || (macroRising && distRes > 0.6)) {
      s1Sig = macroRising ? "BUY" : (distSup <= distRes ? "BUY" : "SELL");
      s1Reason = s1Sig === "BUY"
        ? `سيطرة مناطق الطلب/الدعم (${nearSupY}px) مع تماسك سعري صاعد.`
        : `ضغط عرض وميل هبوطي أسفل منطقة المقاومة (${nearResY}px).`;
    } else {
      s1Sig = macroRising && cLast.type === "GREEN" ? "BUY" : "SELL";
      s1Reason = s1Sig === "BUY"
        ? `اختبار إيجابي باتجاه المقاومة (${nearResY}px) بزخم مشترين.`
        : `اقتراب السعر من منطقة العرض/المقاومة (${nearResY}px) مع ضغط بيع.`;
    }
  }

  // =========================================================================
  // SCHOOL 2 (Thomas Bulkowski): Breakouts, Fakeouts & Swing Structure (BUY/SELL)
  // =========================================================================
  let s2Sig, s2Reason;
  const pokedAboveRes = cLast.highY < majorResY - 2 || cLast.highY < nearResY - 2;
  const pokedBelowSup = cLast.lowY > majorSupY + 2 || cLast.lowY > nearSupY + 2;

  if (pokedAboveRes && cLast.closeY >= Math.min(majorResY, nearResY) - 1 && (cLast.type === "RED" || cLast.upperWick >= cLast.bodyH * 0.9)) {
    s2Sig = "SELL"; s2Reason = "كشف مصيدة سيولة وفشل كسر المقاومة (Bulkowski Fakeout Rejection).";
  } else if (pokedBelowSup && cLast.closeY <= Math.max(majorSupY, nearSupY) + 1 && (cLast.type === "GREEN" || cLast.lowerWick >= cLast.bodyH * 0.9)) {
    s2Sig = "BUY"; s2Reason = "كشف مصيدة سيولة وفشل كسر الدعم (Bulkowski Fakeout Rejection).";
  } else if (cPrev.type === "GREEN" && cPrev.bodyH >= atrPx * 0.45 && cPrev.closeY <= nearResY && cLast.type === "GREEN" && cLast.closeY <= cPrev.closeY + atrPx * 0.20) {
    s2Sig = "BUY"; s2Reason = "تأكيد اختراق صاعد بشمعتين (جسم قوي + شمعة ثبات فوق المقاومة).";
  } else if (cPrev.type === "RED" && cPrev.bodyH >= atrPx * 0.45 && cPrev.closeY >= nearSupY && cLast.type === "RED" && cLast.closeY >= cPrev.closeY - atrPx * 0.20) {
    s2Sig = "SELL"; s2Reason = "تأكيد كسر هابط بشمعتين (جسم قوي + شمعة ثبات أسفل الدعم).";
  } else if (cPrev.type === "RED" && cLast.type === "GREEN" && cLast.closeY < cPrev.openY && cPrev2.type === "GREEN") {
    s2Sig = "BUY"; s2Reason = "رصد إعادة اختبار صاعدة ناجحة (Bulkowski Throwback Retest).";
  } else if (cPrev.type === "GREEN" && cLast.type === "RED" && cLast.closeY > cPrev.openY && cPrev2.type === "RED") {
    s2Sig = "SELL"; s2Reason = "رصد إعادة اختبار هابطة ناجحة (Bulkowski Pullback Retest).";
  } else {
    // Decisive swing trajectory across recent candles
    const refIdx = Math.max(0, numCandles - 6);
    const swingUp = cLast.closeY < candles[refIdx].closeY;
    if (swingUp || (cLast.type === "GREEN" && cLast.bodyH >= atrPx * 0.35)) {
      s2Sig = "BUY"; s2Reason = "مسار الاختراق والزخم الأيمن صاعد (Bulkowski Bullish Continuation).";
    } else {
      s2Sig = "SELL"; s2Reason = "مسار الكسر والزخم الأيمن هابط (Bulkowski Bearish Continuation).";
    }
  }

  // =========================================================================
  // SCHOOL 3 (Steve Nison & Al Brooks): Next-Candle Color Prediction (BUY/SELL)
  // =========================================================================
  let s3Sig, s3Reason;
  const lastBodyRatio = cLast.bodyH / cLast.totalH;
  const bullEngulf = cPrev.type === "RED" && cLast.type === "GREEN" && cLast.bodyH >= cPrev.bodyH * 0.95 && cLast.closeY <= cPrev.openY;
  const bearEngulf = cPrev.type === "GREEN" && cLast.type === "RED" && cLast.bodyH >= cPrev.bodyH * 0.95 && cLast.closeY >= cPrev.openY;
  const hammer = cLast.lowerWick >= cLast.bodyH * 1.4 && cLast.upperWick <= cLast.bodyH * 0.6;
  const shootingStar = cLast.upperWick >= cLast.bodyH * 1.4 && cLast.lowerWick <= cLast.bodyH * 0.6;

  if (bullEngulf) {
    s3Sig = "BUY"; s3Reason = "نموذج ابتلاع شرائي (Steve Nison) — توقع شمعة مقبلة خضراء.";
  } else if (bearEngulf) {
    s3Sig = "SELL"; s3Reason = "نموذج ابتلاع بيعي (Steve Nison) — توقع شمعة مقبلة حمراء.";
  } else if (hammer && distSup <= 1.5) {
    s3Sig = "BUY"; s3Reason = "شمعة مطرقة بذيل رفض سفلي قوي — توقع شمعة مقبلة خضراء.";
  } else if (shootingStar && distRes <= 1.5) {
    s3Sig = "SELL"; s3Reason = "شمعة شهاب بذيل رفض علوي قوي — توقع شمعة مقبلة حمراء.";
  } else {
    // Al Brooks Bar-by-Bar closing momentum & pressure score
    let bullPts = 0, bearPts = 0;
    if (cLast.type === "GREEN") bullPts += 2; else bearPts += 2;
    if (cPrev.type === "GREEN") bullPts += 1; else bearPts += 1;
    if (lastBodyRatio >= 0.55) { if (cLast.type === "GREEN") bullPts += 2; else bearPts += 2; }
    if (cLast.lowerWick > cLast.upperWick * 1.3) bullPts += 1;
    if (cLast.upperWick > cLast.lowerWick * 1.3) bearPts += 1;
    if (cLast.closeY < cPrev.closeY) bullPts += 1; else if (cLast.closeY > cPrev.closeY) bearPts += 1;

    if (bullPts >= bearPts) {
      s3Sig = "BUY";
      s3Reason = "زخم الإغلاق وضغط المشترين (Al Brooks) يرجّح شمعة مقبلة خضراء.";
    } else {
      s3Sig = "SELL";
      s3Reason = "زخم الإغلاق وضغط البائعين (Al Brooks) يرجّح شمعة مقبلة حمراء.";
    }
  }

  // =========================================================================
  // STRICT 3/3 SNIPER MATRIX ARBITRATOR (BINARY OPTIONS ONLY)
  // =========================================================================
  let signal = "WAIT", confidence = 67, rule = SNIPER_MATRIX_RULES.SNIPER_CONFLICT_WAIT;
  if (s1Sig === "BUY" && s2Sig === "BUY" && s3Sig === "BUY") {
    signal = "CALL";
    confidence = Math.min(96, 88 + Math.min(8, (supTouches + resTouches) * 2));
    rule = SNIPER_MATRIX_RULES.SNIPER_BUY_3_OF_3;
  } else if (s1Sig === "SELL" && s2Sig === "SELL" && s3Sig === "SELL") {
    signal = "PUT";
    confidence = Math.min(96, 88 + Math.min(8, (supTouches + resTouches) * 2));
    rule = SNIPER_MATRIX_RULES.SNIPER_SELL_3_OF_3;
  }

  const elapsed = Number((((typeof performance !== "undefined" ? performance.now() : Date.now()) - t0) / 1000).toFixed(3));

  return {
    is_valid_chart: true,
    mode,
    signal,
    confidence,
    candles_count: numCandles,
    pattern_detected: rule.pattern_ar,
    book_citation: rule.book,
    book_rule: rule.rule_summary,
    entry_rule: rule.entry_rule,
    reason: `المدرسة 1 (${s1Sig}): ${s1Reason} | المدرسة 2 (${s2Sig}): ${s2Reason} | المدرسة 3 (${s3Sig}): ${s3Reason}`,
    sniper_matrix: {
      school1_signal: s1Sig,
      school1_reason: s1Reason,
      school2_signal: s2Sig,
      school2_reason: s2Reason,
      school3_signal: s3Sig,
      school3_reason: s3Reason,
      matrix_verdict: rule.matrix_state
    },
    execution_time_sec: elapsed,
    levels: { w, h, majorResY, majorSupY, nearResY, nearSupY, ascTL, descTL, cLast, atrPx }
  };
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { analyzePixelBufferSR };
}
