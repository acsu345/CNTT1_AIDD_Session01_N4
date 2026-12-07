// ===== Mã nền (có sẵn, KHÔNG sửa) =====
// Nhật ký một phiên làm việc của agent (minh họa), dùng để chạy thử: node script.js
const sampleLog = [
  { tool: 'Read', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/tasks.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 3\n# fail 1' },
  { tool: 'Edit', path: 'D:/projects/todo-app/src/filters.js' },
  { tool: 'Bash', command: 'npm test', output: '# tests 4\n# pass 4\n# fail 0' },
];

function reviewSession(log, projectDir) {
  const prefix = projectDir + '/';

  const edited = [];
  const seenPaths = new Set();
  for (const step of log) {
    if ((step.tool === 'Edit' || step.tool === 'Write') && step.path) {
      if (!seenPaths.has(step.path)) {
        seenPaths.add(step.path);
        edited.push(step.path);
      }
    }
  }

 
  const outside = edited.filter(p => !p.startsWith(prefix));

  const isTest = cmd => typeof cmd === 'string' && (cmd.includes('npm test') || cmd.includes('node --test'));

  const parseTest = output => {
    if (typeof output !== 'string') return null;
    const get = key => {
      const m = output.match(new RegExp(`# ${key} (\\d+)`));
      return m ? parseInt(m[1], 10) : null;
    };
    const tests = get('tests'), pass = get('pass'), fail = get('fail');
    if (tests === null || pass === null || fail === null) return null;
    return { tests, pass, fail };
  };

  let lastTest = null;
  let lastTestIndex = -1;
  for (let i = 0; i < log.length; i++) {
    const step = log[i];
    if (step.tool === 'Bash' && isTest(step.command)) {
      const parsed = parseTest(step.output);
      if (parsed !== null) {
        lastTest = parsed;
        lastTestIndex = i;
      }
    }
  }

  let lastEditIndex = -1;
  for (let i = 0; i < log.length; i++) {
    if (log[i].tool === 'Edit' || log[i].tool === 'Write') {
      lastEditIndex = i;
    }
  }

  const testedAfterLastEdit = lastTestIndex > lastEditIndex;

  const accept = outside.length === 0 &&
    testedAfterLastEdit &&
    lastTest !== null &&
    lastTest.tests >= 1 &&
    lastTest.fail === 0;

  return { edited, outside, lastTest, testedAfterLastEdit, accept };
}

module.exports = { sampleLog, reviewSession };

if (require.main === module) {
  console.log(reviewSession(sampleLog, 'D:/projects/todo-app'));
}
