# The iPhone Shortcut

This is the "widget." Tap it, type an amount, tap a category, tap a card, done —
without opening an app.

### Why a Shortcut and not a real widget

iOS widgets **cannot contain text fields**. Since iOS 17 they can hold buttons
and toggles, but there is no way to type an amount directly into one. Every
"expense widget" on the App Store is really a shortcut that opens its app to an
entry screen. A Shortcut skips that round trip: the prompts appear right over
whatever you're doing, and you never leave the screen you're on.

It also reads your card and category lists from the server every time it runs, so
**when you add a card in Settings it appears in the menu immediately** — you never
have to edit the Shortcut again.

---

## Before you start

Have these two things ready:

- Your deployed URL, e.g. `https://spendify-yourname.vercel.app`
- Your `SHORTCUT_TOKEN` from `.env.local`

Check the endpoint works first. From your computer:

```bash
curl -H "Authorization: Bearer YOUR_SHORTCUT_TOKEN" \
  https://YOUR-APP.vercel.app/api/options
```

You should get back your accounts and categories as JSON. If you get
`{"ok":false,"message":"Unauthorized"}`, the token doesn't match what's deployed.

---

## Build it

Open the **Shortcuts** app → **+** → name it **Log Expense**.

Add these ten actions in order.

### 1 · Ask for the amount

**Add Action → "Ask for Input"**

- Input Type: **Number**
- Prompt: `How much?`

### 2 · Fetch your current lists

**Add Action → "Get Contents of URL"**

- URL: `https://YOUR-APP.vercel.app/api/options`
- Tap the **▸** arrow to expand it:
  - Method: **GET**
  - Headers: add one — key `Authorization`, value `Bearer YOUR_SHORTCUT_TOKEN`
    (the word `Bearer`, a space, then the token)

### 3 · Stash the response

**Add Action → "Set Variable"**

- Variable name: `options`
- Value: **Contents of URL**

> This step matters. Later actions would otherwise re-target the most recent
> output, and you need to read two different keys out of this one response.

### 4 · Pull out the categories

**Add Action → "Get Dictionary Value"**

- Get: **Value** for key `expenseCategories` in **options**

### 5 · Pick a category

**Add Action → "Choose from List"**

- List: **Dictionary Value** (the output of step 4)
- Tap **▸**: Prompt = `Category?`

### 6 · Pull out the cards

**Add Action → "Get Dictionary Value"**

- Get: **Value** for key `accounts` in **options**

### 7 · Pick a card

**Add Action → "Choose from List"**

- List: **Dictionary Value** (the output of step 6)
- Prompt: `Which card?`

> Both "Choose from List" actions produce something called _Chosen Item_. When
> you insert variables in the next step, tap the variable and confirm it points
> at the right action — Shortcuts shows you which one you're picking.

### 8 · Send it

**Add Action → "Get Contents of URL"**

- URL: `https://YOUR-APP.vercel.app/api/quick-add`
- Expand **▸**:
  - Method: **POST**
  - Headers: `Authorization` → `Bearer YOUR_SHORTCUT_TOKEN`
  - Request Body: **JSON**, then add four text fields:

| Key        | Type | Value                            |
| ---------- | ---- | -------------------------------- |
| `amount`   | Text | **Provided Input** (from step 1) |
| `type`     | Text | `expense`                        |
| `category` | Text | **Chosen Item** from step 5      |
| `account`  | Text | **Chosen Item** from step 7      |

### 9 · Read the confirmation

**Add Action → "Get Dictionary Value"**

- Get: **Value** for key `message` in **Contents of URL**

### 10 · Show it

**Add Action → "Show Notification"**

- Body: **Dictionary Value**

That's it. Run it once from the Shortcuts app to test — you should get a
notification like:

```
$12.50 · Eating Out · Discover It
$482 spent this month
```

Then check the dashboard; the entry should be there.

---

## Put it somewhere you'll actually reach

Pick whichever suits you — you can do all of them.

| Where                       | How                                                                           |
| --------------------------- | ----------------------------------------------------------------------------- |
| **Home screen icon**        | In the Shortcut's ⓘ settings → **Add to Home Screen**                         |
| **Action Button**           | Settings → Action Button → Shortcut → Log Expense _(iPhone 15 Pro and newer)_ |
| **Control Center**          | Swipe down → **+** → Add a control → Shortcuts → Log Expense _(iOS 18+)_      |
| **Lock Screen**             | Long-press the lock screen → Customize → add a Shortcuts widget               |
| **Back Tap**                | Settings → Accessibility → Touch → Back Tap → Double Tap → Log Expense        |
| **"Hey Siri, log expense"** | Works automatically — the Shortcut's name is the phrase                       |

The Action Button and Back Tap are the fastest: no home screen, no unlocking a
folder, just press and type.

---

## A second Shortcut for income

Duplicate **Log Expense** (long-press → Duplicate), rename it **Log Income**, and
change three things:

1. Step 1 prompt → `How much came in?`
2. Step 4 key → `incomeCategories` _(instead of `expenseCategories`)_
3. Step 8 body → `type` = `income`

Then delete steps 6 and 7 and the `account` field in step 8 — income isn't paid
with a card. Two taps and a number.

Keeping these as two Shortcuts rather than one with a menu means the common case
(an expense) never costs you an extra tap.

---

## Troubleshooting

**"Unauthorized"** — the token in the Shortcut doesn't match `SHORTCUT_TOKEN` in
Vercel. Check for a missing `Bearer ` prefix or a trailing space when it was
pasted.

**The menus are empty** — step 3 or step 4 is pointing at the wrong variable.
Confirm step 4 reads from `options`, not from "Contents of URL".

**"Couldn't find X, filed under Other"** — the category name didn't match. This
is deliberate: a logged expense filed slightly wrong beats a lost one. Check the
name in Settings.

**Amounts land in the wrong month** — set `APP_TIMEZONE` in Vercel to your IANA
zone. It defaults to `America/New_York`.
