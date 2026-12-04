// Chapter 9 mini-project (20 min, needs p4, p5, p6): "Config reader". Four steps, each with its own test box. Every starter carries the solved steps before it.
// Offline: no input and no output files. Edition 2021.
const fill = (code, patches) => patches.reduce((c, [a, b]) => c.replace(a, b), code);

const TOP = `fn main() {}

`;
const TOP3 = `use std::error::Error;

fn main() {}

`;

// Step 1: Port, and Port::new (an Err for 0). Starter: the body is todo.
const PORT_T = `struct Port {
    number: u16,
}

impl Port {
    fn new(number: u16) -> Result<Port, String> {
        todo!()
    }
}

`;
const P_NEW = [['    fn new(number: u16) -> Result<Port, String> {\n        todo!()\n', '    fn new(number: u16) -> Result<Port, String> {\n        if number == 0 {\n            Err(String::from("port 0 is not allowed"))\n        } else {\n            Ok(Port { number })\n        }\n']];
const PORT_S = fill(PORT_T, P_NEW);

// Step 2: check_name. Starter: the body is todo.
const NAME_T = `fn check_name(name: &str) -> Result<String, String> {
    todo!()
}

`;
const P_NAME = [['    todo!()\n', '    if name.is_empty() {\n        Err(String::from("name is empty"))\n    } else {\n        Ok(String::from(name))\n    }\n']];
const NAME_S = fill(NAME_T, P_NAME);

// Step 3: Config and parse_config (name check, port text read as u16, Port built directly). Starter: the body is todo.
const CONFIG_T = `struct Config {
    name: String,
    port: Port,
}

fn parse_config(name: &str, port: &str) -> Result<Config, Box<dyn Error>> {
    todo!()
}

`;
const P_CONFIG = [['    todo!()\n', '    let name = check_name(name)?;\n    let number: u16 = port.parse()?;\n    Ok(Config { name, port: Port { number } })\n']];
const CONFIG_S = fill(CONFIG_T, P_CONFIG);

// Step 4: parse_config asks Port::new to check the number (port 0 is refused).
const P_CHECK = [['    Ok(Config { name, port: Port { number } })\n', '    let checked = Port::new(number)?;\n    Ok(Config { name, port: checked })\n']];

// Test boxes, one per step.
const TEST1 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_normal_port_is_kept() {
        let p = Port::new(8080).unwrap();
        assert_eq!(p.number, 8080);
    }

    #[test]
    fn port_zero_is_an_error() {
        assert!(Port::new(0).is_err());
    }
}
`;
const TEST2 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_name_is_kept() {
        assert_eq!(check_name("Ana").unwrap(), "Ana");
    }

    #[test]
    fn an_empty_name_is_an_error() {
        assert!(check_name("").is_err());
    }
}
`;
const TEST3 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_good_config_is_read() {
        let c = parse_config("Ana", "8080").unwrap();
        assert_eq!(c.name, "Ana");
        assert_eq!(c.port.number, 8080);
    }

    #[test]
    fn a_port_that_is_not_a_number_is_an_error() {
        assert!(parse_config("Ana", "eighty").is_err());
    }

    #[test]
    fn an_empty_name_is_an_error() {
        assert!(parse_config("", "8080").is_err());
    }
}
`;
const TEST4 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn port_zero_in_a_config_is_an_error() {
        assert!(parse_config("Ana", "0").is_err());
    }

    #[test]
    fn a_normal_port_still_works() {
        let c = parse_config("Ben", "3000").unwrap();
        assert_eq!(c.port.number, 3000);
    }
}
`;

module.exports = {
  title: 'Config reader',
  intro: 'Build a small config reader in four steps, about 20 minutes. Step 1 checks a port number, step 2 checks a name, step 3 reads a whole config from two pieces of text, and step 4 makes the reader refuse port 0. Each step has its own test box. `todo!()` marks a place where you write code: replace it. [[Do them in order]]: every starter already holds the steps before it.',
  steps: [
    {
      name: 'port', want: '2 passed',
      goal: 'Step 1 of 4. Write the port check. `Port` holds one number, `number`. `Port::new` takes a `u16`. When the number is 0 it gives back an `Err` with the text `port 0 is not allowed`. For any other number it gives back an `Ok` with the `Port` inside.\n\nReplace the `todo!()` line in `new`.',
      hint: 'Which number should the function refuse? What should it hand back when it refuses, and what should it hand back when the number is fine?',
      starter: `${TOP}${PORT_T}${TEST1}`,
      patch: P_NEW,
    },
    {
      name: 'name', want: '2 passed',
      goal: 'Step 2 of 4. Write the name check. `check_name` takes the name as text. An empty name gives back an `Err` with the text `name is empty`. Any other name gives back an `Ok` with the name copied into a `String`. Step 1 is done.\n\nReplace the `todo!()` line in `check_name`.',
      hint: 'How can the function tell that the text has no letters at all? What type can hold a name after the text it came from is gone?',
      starter: `${TOP}${PORT_S}${NAME_T}${TEST2}`,
      patch: P_NAME,
    },
    {
      name: 'read', want: '3 passed',
      goal: 'Step 3 of 4. Read a whole config. `parse_config` takes a name and a port, both as text, and gives back a `Config`. First check the name with `check_name`. Then turn the port text into a `u16` with `parse`. Then build the `Config`, with the number wrapped in a `Port`. Step 4 adds the port check. A failure from either line goes back up to the caller, so the error type is `Box<dyn Error>`: any kind of error.\n\nReplace the `todo!()` line in `parse_config`. Steps 1 and 2 are done.',
      hint: 'The name check can fail, and so can the port text. Which two lines can fail, and what should happen to the error from each? What does the text need to become before it is a number?',
      starter: `${TOP3}${PORT_S}${NAME_S}${CONFIG_T}${TEST3}`,
      patch: P_CONFIG,
    },
    {
      name: 'port check', want: '2 passed',
      goal: 'Step 4 of 4. Make the reader refuse port 0. `parse_config` must not build a `Port` by hand any more: pass the number to `Port::new` and pass its failure back the same way as the other lines. Store the checked `Port` in the `Config`. Steps 1 to 3 are done.\n\nReplace the line that builds the `Config`: the last line of `parse_config`.',
      hint: 'Which function already refuses port 0? Can the reader let that function make the port, instead of making it itself?',
      starter: `${TOP3}${PORT_S}${NAME_S}${CONFIG_S}${TEST4}`,
      patch: P_CHECK,
    },
  ],
};
