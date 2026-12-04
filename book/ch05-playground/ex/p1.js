// p1 ladder: fill a struct literal; write make_user with the shorthand.
const r = String.raw;
module.exports = {
  p1: {
    easy: {
      name: 'make a point', want: '2 passed',
      goal: 'The function `make_point` should build a `Point` from its two arguments. Right now it always gives the point (0, 0). Fix it.',
      hint: 'Which values should go in the fields? What do you notice about the names of the parameters and the names of the fields?',
      starter: r`struct Point {
    x: i32,
    y: i32,
}

fn make_point(x: i32, y: i32) -> Point {
    Point { x: 0, y: 0 }
}

fn main() {
    let p = make_point(3, 4);
    println!("{} {}", p.x, p.y);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn x_comes_from_the_argument() {
        assert_eq!(make_point(3, 4).x, 3);
    }

    #[test]
    fn y_comes_from_the_argument() {
        assert_eq!(make_point(3, 4).y, 4);
    }
}
`,
      patch: [['Point { x: 0, y: 0 }', 'Point { x, y }']],
    },
    hard: {
      name: 'make a user', want: '3 passed',
      goal: 'The function `make_user` should build a `User` from the name and the email it gets. A new user is `active` and has 1 login. Right now it ignores its arguments. Fix it.',
      hint: 'Which fields come from the arguments? Look hard at the two fixed values: is a brand-new user really inactive, with 0 logins?',
      starter: r`struct User {
    name: String,
    email: String,
    active: bool,
    logins: u64,
}

fn make_user(name: String, email: String) -> User {
    User {
        name: String::from(""),
        email: String::from(""),
        active: false,
        logins: 0,
    }
}

fn main() {
    let u = make_user(String::from("ana"), String::from("ana@mail.com"));
    println!("{} {}", u.name, u.email);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fields_come_from_the_arguments() {
        let u = make_user(String::from("ana"), String::from("ana@mail.com"));
        assert_eq!(u.name, "ana");
        assert_eq!(u.email, "ana@mail.com");
    }

    #[test]
    fn a_new_user_is_active() {
        let u = make_user(String::from("bo"), String::from("bo@mail.com"));
        assert!(u.active);
    }

    #[test]
    fn a_new_user_has_one_login() {
        let u = make_user(String::from("cy"), String::from("cy@mail.com"));
        assert_eq!(u.logins, 1);
    }
}
`,
      patch: [['User {\n        name: String::from(""),\n        email: String::from(""),\n        active: false,\n        logins: 0,\n    }', 'User {\n        name,\n        email,\n        active: true,\n        logins: 1,\n    }']],
    },
  },
};
