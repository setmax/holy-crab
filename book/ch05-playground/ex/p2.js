// p2 ladder: update syntax on Copy fields; update syntax with a String that is replaced.
const r = String.raw;
module.exports = {
  p2: {
    easy: {
      name: 'taller box', want: '2 passed',
      goal: 'The function `taller` takes a `Rect` and gives back a `Rect` that is the same but with a height of 10. Right now it forgets the width and the depth. Fix it with the update syntax.',
      hint: 'Which fields stay the same? How can you say "the rest of the fields come from the old one" without writing each one?',
      starter: r`struct Rect {
    w: u32,
    h: u32,
    d: u32,
}

fn taller(r: Rect) -> Rect {
    Rect { h: 10, w: 0, d: 0 }
}

fn main() {
    let t = taller(Rect { w: 2, h: 3, d: 4 });
    println!("{} {} {}", t.w, t.h, t.d);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn height_is_ten() {
        assert_eq!(taller(Rect { w: 2, h: 3, d: 4 }).h, 10);
    }

    #[test]
    fn width_and_depth_stay() {
        let t = taller(Rect { w: 2, h: 3, d: 4 });
        assert_eq!(t.w, 2);
        assert_eq!(t.d, 4);
    }
}
`,
      patch: [['Rect { h: 10, w: 0, d: 0 }', 'Rect { h: 10, ..r }']],
    },
    hard: {
      name: 'new email', want: '3 passed',
      goal: 'The function `with_email` takes a `User` and a new email and gives back a `User` that is the same, with the new email. Right now it loses the name, the active flag and the logins. Fix it with the update syntax.',
      hint: 'Which field does the caller give you? Where do the other three fields come from, and how can you take them all at once?',
      starter: r`struct User {
    name: String,
    email: String,
    active: bool,
    logins: u64,
}

fn with_email(u: User, email: String) -> User {
    User {
        name: String::from(""),
        email,
        active: false,
        logins: 0,
    }
}

fn main() {
    let u = User { name: String::from("ana"), email: String::from("a@mail.com"), active: true, logins: 3 };
    let v = with_email(u, String::from("ana@new.com"));
    println!("{} {}", v.name, v.email);
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample() -> User {
        User { name: String::from("ana"), email: String::from("a@mail.com"), active: true, logins: 3 }
    }

    #[test]
    fn email_is_replaced() {
        assert_eq!(with_email(sample(), String::from("ana@new.com")).email, "ana@new.com");
    }

    #[test]
    fn name_stays() {
        assert_eq!(with_email(sample(), String::from("ana@new.com")).name, "ana");
    }

    #[test]
    fn active_and_logins_stay() {
        let v = with_email(sample(), String::from("ana@new.com"));
        assert!(v.active);
        assert_eq!(v.logins, 3);
    }
}
`,
      patch: [['User {\n        name: String::from(""),\n        email,\n        active: false,\n        logins: 0,\n    }', 'User {\n        email,\n        ..u\n    }']],
    },
  },
};
