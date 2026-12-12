// p0 (17.0): words only. No async, await or Future word here (build.js word guard: they start at p1).
const r = String.raw;
module.exports = {
  id: 'p0', brown: '17.0', words: true, title: 'Waiting and computing: I/O-bound and CPU-bound',
  focus: 'Some jobs spend their time waiting for something outside the program (a file, a network answer). Other jobs spend it computing. Only the waiting leaves a gap where other work could run.',
  hook: {
    id: 'h1', expect: { stdout: 'file text 500000500000\n' },
    code: r`use std::thread;
use std::time::Duration;

fn wait_for_file() -> &'static str {
    thread::sleep(Duration::from_millis(300));
    "file text"
}

fn add_up(n: u64) -> u64 {
    let mut total = 0;
    for i in 1..=n {
        total += i;
    }
    total
}

fn main() {
    let text = wait_for_file();
    let sum = add_up(1_000_000);

    println!("{} {}", text, sum);
}
`,
    ask: '`wait_for_file` stands for a job that waits for a file to arrive: the program has nothing to do while it waits. `add_up` keeps the computer busy the whole time. Which of the two jobs leaves a gap where the program could do something else? Would a second helper speed up the other one?',
  },
  worked: [
    { id: 'w1', text: true,
      code: `job A: wait for a file                 job B: add up a million numbers

time  what the program does            time  what the program does
1     asks for the file                1     adds
2     (nothing: waiting)               2     adds
3     (nothing: waiting)               3     adds
4     file arrives, reads it           4     adds
                                       5     done

gap for other work: steps 2 and 3      gap for other work: none
`,
      read: [
        'On the left the program asks for something and then has nothing to do until the answer comes. The wait is outside the program: a disk, a network, a timer. That is an [[I/O-bound]] job.',
        'On the right the program is busy at every step. The speed depends on the processor, not on anything outside. That is a [[CPU-bound]] job.',
        'A gap in the left job is a chance: another job could use steps 2 and 3. The right job has no gap, so a second helper only helps if it has its own core.',
      ],
      words: [
        ['I/O-bound', 'A job that spends most of its time [[b:waiting]] for input or output: a file, a network, a timer. "I/O" means input and output.'],
        ['CPU-bound', 'A job that spends most of its time [[b:computing]]. It runs as fast as the processor can go, and there is no waiting to fill.'],
        ['blocking', 'Waiting in a way that stops the helper completely: it cannot do anything else until the wait ends. `thread::sleep` is blocking.'],
      ] },
  ],
  predict: [
    { id: 'q1', text: true,
      code: `job 1: download a picture      (the program waits for the network)
job 2: shrink a picture        (the program multiplies numbers)
job 3: wait 5 seconds, then log a line`,
      ask: 'Which jobs are I/O-bound?',
      options: ['Jobs 1 and 3', 'Only job 1', 'Jobs 1, 2 and 3', 'Only job 2'], answer: 0,
      say: 'Job 1 waits for the network and job 3 waits for a timer: both spend their time waiting, so both are I/O-bound. Job 2 computes the whole time, so it is CPU-bound.',
      twin: {
        id: 'q1t', text: true,
        code: `job 1: read a big file from a slow disk   (the program waits)
job 2: sort a list of 10 million numbers  (the program computes)
job 3: wait for a message from a server`,
        ask: 'Which jobs are CPU-bound?',
        options: ['Only job 2', 'Jobs 1 and 3', 'Jobs 1, 2 and 3', 'Only job 1'], answer: 0,
        say: 'Sorting keeps the processor busy, so job 2 is CPU-bound. Reading from a slow disk and waiting for a server are waits, so jobs 1 and 3 are I/O-bound.' } },
    { id: 'q2', text: true,
      code: `one helper, two jobs:
  job A waits 3 seconds for a file
  job B waits 3 seconds for a network answer

run A, then B:   6 seconds
start both, then wait for both:   ?`,
      ask: 'If the one helper can start both waits and then wait for both together, how long can the whole thing take?',
      options: ['About 3 seconds: the waits overlap', 'About 6 seconds: one helper cannot overlap anything', 'About 9 seconds: starting costs extra time', 'About 1.5 seconds: each wait gets shorter'], answer: 0,
      say: 'A wait does not need the helper. While job A waits, the helper can start job B, so both waits run in the same 3 seconds. This is the whole reason the chapter exists: waiting can overlap, even with one helper.' },
    { id: 'q3', text: true,
      code: `job: add up 1 000 000 000 numbers
machine: one core`,
      ask: 'Would starting a second helper on the same single core make this job finish sooner?',
      options: ['No: there is no waiting to fill, and the one core is already busy', 'Yes: two helpers always finish a job in half the time', 'Yes, because the second helper can read while the first adds', 'Only if the numbers are small'], answer: 0,
      say: 'A CPU-bound job already uses every step of the core. A second helper on the same core only takes turns with the first, so the total work stays the same. More cores would help; more helpers on one core do not.' },
  ],
  rules: [
    '[[I/O-bound]] = most of the time is waiting for something outside the program (a file, a network, a timer).',
    '[[CPU-bound]] = most of the time is computing. It is as fast as the processor, with no wait to fill.',
    'A wait leaves a gap, and other work can use the gap. A computation leaves no gap.',
    'Waits can overlap, even with one helper. Computations only overlap when there are more cores.',
  ],
  codes: [],
  sum: {
    ask: 'In your own words: what is the difference between an I/O-bound job and a CPU-bound job, and which one leaves a gap for other work?',
    ref: 'An I/O-bound job spends its time waiting for something outside the program, like a file, a network answer or a timer. A CPU-bound job spends its time computing, so the processor is busy at every step. The waiting job leaves a gap that other work can use, so waits can overlap even with one helper. The computing job has no gap; only more cores can speed it up.',
    points: ['I/O-bound = mostly waiting for something outside the program, CPU-bound = mostly computing', 'waiting leaves a gap that other work can fill, computing does not', 'waits can overlap even with one helper, computing needs more cores'],
  },
};
