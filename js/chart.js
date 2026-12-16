window.TodoApp = window.TodoApp || {};

(function (app) {
  function getChartData(period) {
    const now = new Date();
    const labels = [];
    const activeCounts = [];
    const doneCounts = [];
    const tasks = app.state.tasks;

    if (period === 'daily') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        const dayEnd = dayStart + 86400000;
        labels.push(i === 0 ? 'Hari Ini' : d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' }));

        doneCounts.push(tasks.filter(t => t.done && t.completedAt >= dayStart && t.completedAt < dayEnd).length);
        activeCounts.push(tasks.filter(t => !t.done && t.createdAt >= dayStart && t.createdAt < dayEnd).length);
      }
    } else if (period === 'weekly') {
      const dayOfWeek = (now.getDay() + 6) % 7;
      const thisWeekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek).getTime();
      const weekMs = 7 * 86400000;

      for (let w = 3; w >= 0; w--) {
        const start = thisWeekStart - w * weekMs;
        const end = start + weekMs;
        labels.push(w === 0 ? 'Minggu Ini' : (w === 1 ? 'Minggu Lalu' : `${w} Mgg Lalu`));

        doneCounts.push(tasks.filter(t => t.done && t.completedAt >= start && t.completedAt < end).length);
        activeCounts.push(tasks.filter(t => !t.done && t.createdAt >= start && t.createdAt < end).length);
      }
    } else {
      for (let m = 5; m >= 0; m--) {
        const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
        const start = d.getTime();
        const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
        labels.push(d.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' }));

        doneCounts.push(tasks.filter(t => t.done && t.completedAt >= start && t.completedAt < end).length);
        activeCounts.push(tasks.filter(t => !t.done && t.createdAt >= start && t.createdAt < end).length);
      }
    }

    return { labels, activeCounts, doneCounts };
  }

  function drawSeries(ctx, points, strokeColor, fillTop, fillBottom, baselineY) {
    if (points.length === 0) return;

    const grad = ctx.createLinearGradient(0, 12, 0, baselineY);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBottom);

    ctx.beginPath();
    ctx.moveTo(points[0].x, baselineY);
    points.forEach(pt => ctx.lineTo(pt.x, pt.y));
    ctx.lineTo(points[points.length - 1].x, baselineY);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    points.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.stroke();

    points.forEach(pt => {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = strokeColor;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    });
  }

  app.chart = {
    render() {
      document.querySelectorAll('.period-tab').forEach(btn => {
        btn.classList.toggle('is-active', btn.dataset.period === app.state.chartPeriod);
      });

      const subtitleMap = {
        daily: 'Aktivitas 7 hari terakhir (harian)',
        weekly: 'Aktivitas 4 minggu terakhir (mingguan)',
        monthly: 'Aktivitas 6 bulan terakhir (bulanan)'
      };
      document.getElementById('chart-subtitle').textContent = subtitleMap[app.state.chartPeriod];

      const totalAll = app.state.tasks.length;
      const doneAll = app.state.tasks.filter(t => t.done).length;
      const ratePct = totalAll === 0 ? 0 : Math.round((doneAll / totalAll) * 100);
      const rateBadge = document.getElementById('chart-rate-badge');
      if (rateBadge) {
        rateBadge.textContent = (ratePct > 0 ? '+ ' : '') + ratePct + '%';
      }

      const canvas = document.getElementById('stats-chart');
      if (!canvas) return;
      const wrap = canvas.parentElement;
      const width = wrap ? wrap.clientWidth : 600;
      const height = wrap ? wrap.clientHeight : 192;
      if (width === 0 || height === 0) return;

      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const { labels, activeCounts, doneCounts } = getChartData(app.state.chartPeriod);
      const maxVal = Math.max(1, ...activeCounts, ...doneCounts);

      const padLeft = 28;
      const padRight = 14;
      const padTop = 14;
      const padBottom = 26;
      const plotW = Math.max(10, width - padLeft - padRight);
      const plotH = Math.max(10, height - padTop - padBottom);
      const baselineY = padTop + plotH;

      // Gridlines & Y labels
      const steps = Math.min(4, maxVal);
      ctx.font = '11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      for (let s = 0; s <= steps; s++) {
        const val = Math.round((maxVal / steps) * s);
        const y = baselineY - (val / maxVal) * plotH;
        ctx.beginPath();
        ctx.moveTo(padLeft, y);
        ctx.lineTo(width - padRight, y);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#64748b';
        ctx.fillText(String(val), padLeft - 8, y);
      }

      const count = labels.length;
      const xAt = idx => (count <= 1 ? padLeft + plotW / 2 : padLeft + (idx / (count - 1)) * plotW);
      const yAt = val => baselineY - (val / maxVal) * plotH;

      // Vertical gridlines & X labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      labels.forEach((lbl, idx) => {
        const x = xAt(idx);
        ctx.beginPath();
        ctx.moveTo(x, padTop);
        ctx.lineTo(x, baselineY);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = '#64748b';
        ctx.fillText(lbl, x, baselineY + 8);
      });

      const activePts = activeCounts.map((v, i) => ({ x: xAt(i), y: yAt(v) }));
      const donePts = doneCounts.map((v, i) => ({ x: xAt(i), y: yAt(v) }));

      drawSeries(ctx, activePts, '#1d6fa5', 'rgba(37, 99, 235, 0.22)', 'rgba(37, 99, 235, 0.02)', baselineY);
      drawSeries(ctx, donePts, '#2bb3d6', 'rgba(14, 165, 233, 0.24)', 'rgba(14, 165, 233, 0.02)', baselineY);
    }
  };

  window.addEventListener('resize', () => {
    if (app.state && app.state.statsOpen) {
      app.chart.render();
    }
  });
})(window.TodoApp);
