const form = document.querySelector('form');
const message = document.querySelector('#message');
const printers = document.querySelector('#printers');
const waiting = document.querySelector('#waiting');
const completed = document.querySelector('#completed');

function jobRow(title, description) {
  const row = document.createElement('li');
  const text = document.createElement('div');
  const details = document.createElement('small');
  text.textContent = title;
  details.textContent = description;
  text.append(details);
  row.append(text);
  return row;
}

function control(label, path) {
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = () => updateQueue(path);
  return button;
}

function render(jobs) {
  printers.replaceChildren();
  waiting.replaceChildren();
  completed.replaceChildren();
  const available = [];
  for (const id of [1, 2]) {
    const active = jobs.find(job => job.status === 'RUNNING' && job.printerId === id);
    const row = jobRow('Printer ' + id, active ? active.label + ' · ' + active.material : 'Available');
    if (active) {
      row.append(control('Finish print', '/' + active.id + '/finish'));
    } else {
      available.push(id);
    }
    printers.append(row);
  }

  for (const job of jobs) {
    const submitted = new Date(job.arrivedAt).toLocaleString();
    const details = job.material + ' · Submitted ' + submitted;
    if (job.status === 'WAITING') {
      const row = jobRow(job.label, details);
      for (const id of available) {
        row.append(control('Start on ' + id, '/' + job.id + '/start?printerId=' + id));
      }
      waiting.append(row);
    } else if (job.status === 'DONE') {
      completed.append(jobRow(job.label, 'Printer ' + job.printerId + ' · ' + details));
    }
  }
  if (!waiting.childElementCount) waiting.textContent = 'No jobs waiting.';
  if (!completed.childElementCount) completed.textContent = 'No completed prints yet.';
}

async function updateQueue(path, submission) {
  message.textContent = '';
  document.querySelectorAll('button').forEach(button => button.disabled = true);
  try {
    if (path !== undefined) {
      const options = {method: 'POST'};
      if (submission) {
        options.headers = {'Content-Type': 'application/json'};
        options.body = JSON.stringify(submission);
      }
      const response = await fetch('/api/jobs' + path, options);
      if (response.status === 409) {
        message.textContent = 'Another operator updated the queue. Check the available printers below.';
      } else if (!response.ok) {
        message.textContent = 'Could not save the change. Check the queue and try again.';
      } else if (submission) {
        form.reset();
      }
    }
    const response = await fetch('/api/jobs');
    if (!response.ok) throw new Error();
    render(await response.json());
  } catch {
    message.textContent = 'Could not confirm the queue state. Reload before trying again.';
  } finally {
    document.querySelectorAll('button').forEach(button => button.disabled = false);
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  updateQueue('', Object.fromEntries(new FormData(form)));
});
updateQueue();
