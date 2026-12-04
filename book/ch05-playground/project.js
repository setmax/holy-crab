// Chapter 5 mini-project (20 min, needs p1, p3, p4, p5, p6): "Shop item". Four steps, each with its own test box. Every starter carries the solved steps before it.
// Offline: no input and no output files. Edition 2021.
const TOP = `fn main() {}

`;

const STRUCT = `#[derive(Debug)]
struct Item {
    name: String,
    qty: u32,
    price: u32,
}

`;

// The methods, as a starter (todo) and as the solution. Each step's impl block holds the solved methods before it.
const NEW_T = `    fn new(name: String, qty: u32, price: u32) -> Item {
        todo!()
    }
`;
const NEW_S = `    fn new(name: String, qty: u32, price: u32) -> Item {
        Item { name, qty, price }
    }
`;
const TOTAL_T = `    fn total(&self) -> u32 {
        todo!()
    }
`;
const TOTAL_S = `    fn total(&self) -> u32 {
        self.qty * self.price
    }
`;
const RESTOCK_T = `    fn restock(&mut self, n: u32) {
        todo!()
    }
`;
const RESTOCK_S = `    fn restock(&mut self, n: u32) {
        self.qty += n;
    }
`;
const RENAME_T = `    fn rename(self, name: String) -> Item {
        todo!()
    }
`;
const RENAME_S = `    fn rename(self, name: String) -> Item {
        Item { name, qty: self.qty, price: self.price }
    }
`;

const IMPL = (methods) => `impl Item {
${methods}}

`;

// Test boxes, one per step.
const TEST1 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_new_item_keeps_its_fields() {
        let item = Item::new(String::from("pen"), 4, 150);
        assert_eq!(item.name, "pen");
        assert_eq!(item.qty, 4);
        assert_eq!(item.price, 150);
    }

    #[test]
    fn a_new_item_can_start_with_no_stock() {
        let item = Item::new(String::from("cup"), 0, 75);
        assert_eq!(item.qty, 0);
    }
}
`;
const TEST2 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn total_is_quantity_times_price() {
        let item = Item::new(String::from("pen"), 4, 150);
        assert_eq!(item.total(), 600);
    }

    #[test]
    fn an_item_with_no_stock_has_total_zero() {
        let item = Item::new(String::from("cup"), 0, 75);
        assert_eq!(item.total(), 0);
    }
}
`;
const TEST3 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn restock_adds_to_the_quantity() {
        let mut item = Item::new(String::from("pen"), 4, 150);
        item.restock(3);
        assert_eq!(item.qty, 7);
    }

    #[test]
    fn two_restocks_add_both_amounts() {
        let mut item = Item::new(String::from("pen"), 4, 150);
        item.restock(3);
        item.restock(2);
        assert_eq!(item.qty, 9);
    }
}
`;
const TEST4 = `#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rename_changes_the_name_and_keeps_the_rest() {
        let item = Item::new(String::from("pen"), 4, 150);
        let renamed = item.rename(String::from("gel pen"));
        assert_eq!(renamed.name, "gel pen");
        assert_eq!(renamed.qty, 4);
        assert_eq!(renamed.price, 150);
    }

    #[test]
    fn a_renamed_item_has_the_same_total() {
        let item = Item::new(String::from("pen"), 4, 150);
        let renamed = item.rename(String::from("gel pen"));
        assert_eq!(renamed.total(), 600);
    }
}
`;

module.exports = {
  title: 'Shop item',
  intro: 'Build a shop item in four steps, about 20 minutes. Step 1 makes an item. Step 2 gives its total price. Step 3 adds stock. Step 4 gives the item a new name. Each step has its own test box. `todo!()` marks a place where you write code: replace it. [[Do them in order]]: every starter already holds the steps before it.',
  steps: [
    {
      name: 'new', want: '2 passed',
      goal: 'Step 1 of 4. Write `Item::new`. It takes a name, a quantity and a price, and gives back an `Item` with those three values inside.\n\nReplace the `todo!()` line in `new`.',
      hint: 'Which value goes under which field name? Does the function need to keep any value for later?',
      starter: `${TOP}${STRUCT}${IMPL(NEW_T)}${TEST1}`,
      patch: [[NEW_T, NEW_S]],
    },
    {
      name: 'total', want: '2 passed',
      goal: 'Step 2 of 4. Write `total`. It gives back the price of all the stock: the quantity times the price. An item with no stock has a total of 0. Step 1 is done.\n\nReplace the `todo!()` line in `total`.',
      hint: 'If you buy 4 pens at 150 each, what do you pay? Which two fields hold those two numbers?',
      starter: `${TOP}${STRUCT}${IMPL(NEW_S + TOTAL_T)}${TEST2}`,
      patch: [[TOTAL_T, TOTAL_S]],
    },
    {
      name: 'restock', want: '2 passed',
      goal: 'Step 3 of 4. Write `restock`. It adds `n` to the quantity of the item. The function changes the item it is called on. Steps 1 and 2 are done.\n\nReplace the `todo!()` line in `restock`.',
      hint: 'Which field should grow? Does the function need to change the item, or only read it?',
      starter: `${TOP}${STRUCT}${IMPL(NEW_S + TOTAL_S + RESTOCK_T)}${TEST3}`,
      patch: [[RESTOCK_T, RESTOCK_S]],
    },
    {
      name: 'rename', want: '2 passed',
      goal: 'Step 4 of 4. Write `rename`. It takes the item by value, plus a new name. It gives back a new `Item` with the new name and the same quantity and price. Steps 1 to 3 are done.\n\nReplace the `todo!()` line in `rename`.',
      hint: 'Where do the old quantity and price come from? Does the function need the whole old item, or only its fields?',
      starter: `${TOP}${STRUCT}${IMPL(NEW_S + TOTAL_S + RESTOCK_S + RENAME_T)}${TEST4}`,
      patch: [[RENAME_T, RENAME_S]],
    },
  ],
};
