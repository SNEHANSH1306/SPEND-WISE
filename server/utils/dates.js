const isMonth = (m) => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);

const monthRange = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return {
    start: new Date(Date.UTC(y, mo - 1, 1)),
    end: new Date(Date.UTC(y, mo, 1)),
    days: new Date(Date.UTC(y, mo, 0)).getUTCDate(),
  };
};

const shiftMonth = (m, n) => {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(Date.UTC(y, mo - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

const currentMonth = () => new Date().toISOString().slice(0, 7);

module.exports = { isMonth, monthRange, shiftMonth, currentMonth };
