/* The source registry: the one list of what this site ships, where each piece comes from in Figma and
   how sure we are. The component catalog, search, orbit, In practice inspector and every contextual
   "Open in Figma" link read from it. COMPONENT_MAP.md is generated from it (npm run build).

   status  source status read from Figma on the verified date:
             implemented   a "Status · Implemented" marker on the component's section
             in-progress   the page is marked work in progress (🚧) or carries competing markers
             needs-review  the component's own description says "Needs design review"
             unclear       no status marker in Figma ("Source: TL DS 2.0 …" only)
             proposed      Figma calls it a proposed extension (shown as a note, never as a default)
   impl    'live' = implemented in cheers.js and checked against the node; 'reference' = Figma link only
   To add or update a component: see README › "Adding a component from Cheers".
   Plain script: exposes window.CHEERS_REG. */
(function (root) {
  'use strict';
  var FILE = 'https://www.figma.com/design/Sx9ZF9IWSSWLpeBb0h0DJ4/';
  var TL_FILE = 'https://www.figma.com/design/8tWZQSijoyfrpZYJrSve2s/';
  function figma(id, file) { return (file || FILE) + '?node-id=' + String(id).replace(':', '-'); }
  var VERIFIED = '2026-12-03';
  var STATUS = { implemented: 'Implemented', 'in-progress': 'In progress', 'needs-review': 'Needs review', unclear: 'Status not marked', proposed: 'Proposed' };

  var CATEGORIES = [
    ['buttons', 'Buttons', '698:38843'], ['selectors', 'Selectors', '698:39284'], ['inputs', 'Input Fields', '698:39290'],
    ['quantity', 'Quantity Counters', '698:39293'], ['loading', 'Loading states', '698:39296'], ['headers', 'Headers', '698:39297'],
    ['cards', 'Cards', '698:39325'], ['lists', 'Lists', '698:39326'], ['overlays', 'Modals / Sheets / Alerts', '698:39327'],
    ['push', 'Push', '603:2260'], ['icons', 'Icons', '767:41232']
  ];
  var CATEGORY = {}; CATEGORIES.forEach(function (c) { CATEGORY[c[0]] = c[1]; });

  var C = [
    /* Buttons */
    { id: 'button-cta', name: 'Button CTA', category: 'buttons', node: '578:1159', usageNode: '698:38843', status: 'in-progress', impl: 'live', scenes: ['item', 'checkout'],
      purpose: 'The main action on a screen, in Primary, Secondary and Tertiary weights.', aliases: ['button', 'primary button', 'cta', 'call to action', 'secondary button', 'tertiary button', 'add to cart', 'place order'],
      statusNote: 'The Buttons page is marked in progress (🚧). The component itself has no status marker. “Proposed [DO NOT USE]” (698:39103) is excluded.',
      controls: [['type', 'Type', ['primary', 'secondary', 'tertiary']], ['size', 'Size', ['large', 'medium', 'small']], ['state', 'State', ['default', 'pressed', 'loading', 'disabled']], ['content', 'Content', ['one', 'two']], ['icon', 'Icon', ['none', 'left', 'right']]],
      usage: ['Large (50px) is the minimum height for a screen’s primary action. Medium is 42px. Small (32px) is for inline row actions such as Reorder or Join, with a 44pt tap area.', 'Full-width CTAs sit 16px from the screen edges. The floating footer insets its button 24px.', 'Primary first, Secondary below. Never place two Primary CTAs together.', 'Loading replaces the label with the spinner at the same width and ignores repeat taps.', 'Disabled pairs with a reason nearby, such as “Choose a pickup time”.', 'Long labels truncate with an ellipsis; the price never wraps.'],
      specs: [['Height', 'Large 50 · Medium 42 · Small 32'], ['Radius', 'border radius/capsule (800)'], ['Label', 'TL/Body/Semi (Large) · TL/Subtext/Semi (Medium, Small)'], ['Primary fill', 'bg/bg-action'], ['Secondary fill', 'bg/bg-subtle'], ['Tertiary', 'surface/surface-default + 1px border/border-subtle'], ['Disabled', 'bg/bg-action-disabled · text/text-default-inverse-disabled'], ['Keyboard focus', '3px border/border-tab-focus ring (web only)']],
      notes: ['Small Loading variants are 72px wide in Figma while the guide says width stays unchanged; the code keeps the starting width.', 'Primary Pressed has the same fill as Default in the node data but renders lighter in the set; the code follows the render (#515151, about 80% bg-action) pending design confirmation.', 'Small Primary fill is hardcoded #252525 (same value as bg/bg-action).'] },
    { id: 'text-cta', name: 'Text CTA', category: 'buttons', node: '581:636', usageNode: '698:38843', status: 'in-progress', impl: 'live', scenes: [],
      purpose: 'A text-only action for low-emphasis or space-constrained moments.', aliases: ['link button', 'text button', 'see all', 'tertiary link'],
      statusNote: 'Buttons page is marked in progress (🚧); no component status marker.',
      controls: [['type', 'Type', ['primary', 'secondary', 'tertiary']], ['state', 'State', ['default', 'pressed', 'disabled']]],
      usage: ['Use instead of a button where space is tight or the action is secondary.', 'Secondary adds a chevron; Tertiary is a small outlined pill.'],
      specs: [['Label', 'TL/Body/Semi (Primary, Secondary) · TL/Subtext/Semi (Tertiary)'], ['Pressed', 'text/text-secondary'], ['Disabled', 'text/text-default-disabled']],
      notes: ['Secondary white fill and Tertiary #000000 stroke are hardcoded in Figma.'] },
    { id: 'floating-footer', name: 'Floating Footer', category: 'buttons', node: '581:1259', usageNode: '698:38843', status: 'in-progress', impl: 'live', scenes: ['item', 'checkout'],
      purpose: 'A sticky bottom action that fades the content scrolling behind it.', aliases: ['sticky footer', 'sticky button', 'bottom cta', 'fab footer'],
      statusNote: 'Buttons page is marked in progress (🚧).',
      controls: [['inset', 'Show insets', ['off', 'on']]],
      usage: ['24px inset on every side; the White-Gradient-FAB background fades content behind it.', 'The button sits at TL/Elevation/elevation-3.', 'Order/Price style: label left, price right (Button CTA, Two Strings).'],
      specs: [['Padding', '24 (padding & spacing/large)'], ['Background', 'TL/Gradient/White-Gradient-FAB'], ['Button effect', 'TL/Elevation/elevation-3']], notes: [] },
    /* Selectors */
    { id: 'checkbox', name: 'Checkbox', category: 'selectors', node: '587:54', usageNode: '698:39284', status: 'unclear', impl: 'live', scenes: ['item'],
      purpose: 'Choose any number of options, including none.', aliases: ['check box', 'multi select', 'multiselect', 'optional modifier', 'consent'],
      controls: [['checked', 'Selected', ['off', 'on']], ['disabled', 'State', ['default', 'disabled']]],
      usage: ['Place the 24px box inside a full-width row so the whole row is the tap target (at least 44pt).', 'Selection is shown by shape (filled box and check) as well as color.', 'Unavailable: disabled box, 30% text and “Sold out” in words. Never rely on gray alone.'],
      specs: [['Glyph', '24px box (source icon)'], ['Selected', 'icon/icon-default fill + icon/icon-default-inverse check'], ['Disabled', 'bg/bg-action-disabled · border/border-disabled']], notes: ['Default colors are hardcoded #252525 (same value as icon/icon-default).'] },
    { id: 'radio', name: 'Radio Button', category: 'selectors', node: '587:133', usageNode: '698:39284', status: 'unclear', impl: 'live', scenes: ['item'],
      purpose: 'Choose exactly one option from a short list.', aliases: ['radio', 'single select', 'choose 1', 'required modifier', 'option'],
      controls: [['checked', 'Selected', ['off', 'on']], ['disabled', 'State', ['default', 'disabled']]],
      usage: ['Use for required modifier groups (“Choose 1”) and settings with exactly one answer.', 'Make the full row the tap target; arrow keys move between options.', 'Unavailable options stay visible, disabled, with “Sold out” in words.'],
      specs: [['Hit frame', '32 (row ≥ 48)'], ['Glyph', '24 ring + 12 dot'], ['Disabled', 'icon/icon-default-disabled']], notes: [] },
    { id: 'toggle', name: 'Toggle', category: 'selectors', node: '587:175', usageNode: '698:39284', status: 'unclear', impl: 'live', scenes: [],
      purpose: 'An on/off setting that takes effect immediately.', aliases: ['switch', 'on off', 'setting'],
      controls: [['checked', 'On', ['on', 'off']], ['disabled', 'State', ['default', 'disabled']]],
      usage: ['Selecting either option takes immediate effect. Do not use for choices that need a Save action.', 'The whole row is the tap target (68px settings row).'],
      specs: [['Track', '52×32, radius 16'], ['On', 'icon/icon-default'], ['Off', 'icon/icon-secondary'], ['Knob', '28, icon/icon-default-inverse']], notes: ['Track colors use icon roles, as in Figma. Knob position per state is assumed (right = on).'] },
    { id: 'tip-option', name: 'Tip Option', category: 'selectors', node: '629:270', usageNode: '698:39284', status: 'unclear', impl: 'live', scenes: ['checkout'],
      purpose: 'One choice in the checkout tip row, showing the percentage and the amount.', aliases: ['tip', 'tip selector', 'gratuity', 'tip picker', 'percentage'],
      statusNote: 'Tip Option is the checkout tip from Toast Local 4.0. The Tip Selector set (587:4994) carries the engineering note “Only in Scan to Pay at this time”, so checkout uses Tip Option rows, not Tip Selector.',
      controls: [['selected', 'Selected', ['off', 'on']], ['percentage', 'Percentage', ['on', 'off']]],
      usage: ['Selected is a 2px ink border plus bg/bg-subtle, so it is not color alone.', 'Amounts are computed from the subtotal; a row behaves as one radio group.'],
      specs: [['Size', '98×58 (stretches to the row)'], ['Radius', 'border radius/medium (12)'], ['Unselected', '1px border/border-default'], ['Selected', '2px border/border-focus + bg/bg-subtle']],
      notes: ['Tip Selector option instances are the older Rectangle Selector Button (62px); usage says 62px and a 5 × 84 row while Tip Option is 98×58.'] },
    /* Inputs */
    { id: 'text-input', name: 'Text Input', category: 'inputs', node: '587:9036', usageNode: '698:39290', status: 'unclear', impl: 'live', scenes: ['checkout'],
      purpose: 'A labeled single- or multi-line text field with helper or error text.', aliases: ['input', 'text field', 'textfield', 'form field', 'textarea', 'delivery instructions'],
      controls: [['state', 'State', ['default', 'error', 'disabled']], ['size', 'Size', ['default', 'multiline']]],
      usage: ['Fields stack at full content width with the label above and helper or error below; 16px between fields.', 'Error replaces helper text with a specific fix in words, plus the warning icon. Do not clear what the guest typed.', 'Active: ink border and caret. Keyboard focus adds the blue tab-focus ring outside the field.'],
      specs: [['Height', '64 (multiline 124)'], ['Radius', 'border radius/small (8)'], ['Default', '1px border/border-input'], ['Active', '2px border/border-focus'], ['Error', '2px status/status-error + warning icon'], ['Keyboard focus', '3px border/border-tab-focus ring, 5.5px outside'], ['Helper', 'TL/Label/Regular, text/text-secondary']],
      notes: ['Text Input label has no bound text style in Figma (14px SemiBold raw); the code uses TL/Subtext/Semi.'] },
    { id: 'phone-input', name: 'Phone Input', category: 'inputs', node: '587:9574', usageNode: '698:39290', status: 'unclear', impl: 'live', scenes: ['checkout'],
      purpose: 'A phone number field with a country code prefix.', aliases: ['phone', 'phone number', 'tel', 'mobile number'],
      controls: [['state', 'State', ['default', 'error', 'disabled']]],
      usage: ['Keyboard type: phone pad.', 'The label sits inside the field, above the value.'], specs: [['Prefix', '+1 with country chevron'], ['Label', 'TL/Subtext/Regular, text/text-secondary']], notes: ['The US flag artwork in the prefix was not exportable cleanly and is omitted.'] },
    { id: 'dropdown', name: 'Dropdown', category: 'inputs', node: '587:9985', usageNode: '698:39290', status: 'unclear', impl: 'live', scenes: [],
      purpose: 'Choose one value from a list in a field.', aliases: ['select', 'picker', 'menu', 'combo box'],
      controls: [['state', 'State', ['default', 'error', 'disabled']]],
      usage: ['Placeholder “Select one” in 30% ink until a value is chosen.', 'Error shows the warning icon and keeps the chevron.'], specs: [['Chevron', 'icons/arrow-drop-down, 24']], notes: ['No open-menu design exists in Figma; the code uses the native select.'] },
    { id: 'card-input', name: 'Card Input', category: 'inputs', node: '587:10486', usageNode: '698:39290', status: 'unclear', impl: 'live', scenes: ['checkout'],
      purpose: 'A card number field with validated and error states.', aliases: ['credit card', 'card number', 'payment field', 'cc'],
      controls: [['state', 'State', ['default', 'error', 'validated', 'disabled']]],
      usage: ['Error copy is specific: “Your credit card number is incorrect.”', 'Validated shows a check in place of the warning icon.'], specs: [['Leading', 'generic card glyph at 30% (no brand marks in Figma)']], notes: ['No per-brand card marks are designed. The trailing scan-card glyph is undocumented and is omitted.'] },
    /* Quantity */
    { id: 'quantity-picker', name: 'Quantity Picker', category: 'quantity', node: '587:966', usageNode: '698:39293', status: 'unclear', impl: 'live', scenes: ['item'],
      purpose: 'Change how many of an item, with visible bounds.', aliases: ['stepper', 'quantity', 'counter', 'plus minus', 'qty', 'increment'],
      statusNote: 'Figma: “At minimum/At maximum and Small are proposed extensions.” Only Default/Large comes from TL DS 2.0.',
      controls: [['bounds', 'Bounds', ['1–10', '1–3']], ['size', 'Size (Small is proposed)', ['large', 'small']]],
      usage: ['The count is always visible; bounds disable the control rather than hiding it.', 'Large 32px buttons need a 44pt tap area.', 'Item detail: the stepper sits above the add-to-cart CTA, and the price updates with the count.'],
      specs: [['Buttons', '32 circle, 2px border/border-focus'], ['Count', 'TL/Head 3/Regular'], ['Gap', '16'], ['Disabled', 'bg/bg-action-disabled + border/border-disabled at 60%']], notes: ['Large is 127px wide in Figma because of a 24px leading pad; the code drops it (103px).'] },
    { id: 'quick-add', name: 'Quick Add', category: 'quantity', node: '587:919', usageNode: '698:39293', status: 'unclear', impl: 'live', scenes: ['checkout'],
      purpose: 'A compact stepper for menu and cart rows; at 1, minus becomes delete.', aliases: ['stepper', 'remove item', 'delete', 'inline stepper', 'cart quantity'],
      controls: [['qty', 'Quantity', ['2+', '1']], ['style', 'Style', ['default', 'overlay']]],
      usage: ['In a cart row, a count of 1 shows delete instead of minus.', 'Limit reached: plus is disabled.'],
      specs: [['Height', '24 pill'], ['Count', 'TL/Body/Semi'], ['Border', '1.5px border/border-focus']], notes: ['The Cheers checkout composition and Item-row use an unbordered delete · count · add-circle stepper; the cart uses that row pattern.'] },
    /* Loading */
    { id: 'skeleton', name: 'Skeleton', category: 'loading', node: '595:5', usageNode: '698:39296', status: 'needs-review', impl: 'live', scenes: ['browse'],
      purpose: 'Placeholder blocks for the first load of a list or card feed.', aliases: ['loading', 'shimmer', 'placeholder', 'skeleton screen', 'spinner'],
      statusNote: 'The Skeleton set description says “Guidance from TL DS 2.0 Loading state (Needs design review).”',
      controls: [['state', 'State', ['loading', 'loaded']]],
      usage: ['Show skeletons for the first load, then swap in content with no layout shift.', 'Use the spinner only for an action the person started.', 'Text lines use the replaced style’s line height: Body 20, Subtext 18, Label 16.'],
      specs: [['Fill', 'bg/bg-secondary'], ['Radius', 'text 8 · block 12 · card image 16 · avatar round'], ['Motion', 'none specified (static)']], notes: ['No shimmer is specified in Figma, so none is shown.'] },
    /* Headers */
    { id: 'app-header', name: 'App Header', category: 'headers', node: '663:9101', usageNode: '698:39297', status: 'in-progress', impl: 'live', scenes: ['browse', 'checkout'],
      purpose: 'The Toast Local title bar: Main on Home, Sub with a centered title on pushed screens.', aliases: ['header', 'nav bar', 'navigation bar', 'top bar', 'title bar', 'address'],
      statusNote: 'Headers page is marked in progress (🚧) and the component shows both “Implemented” and “Needs review”.',
      controls: [['type', 'Type', ['main', 'sub', 'photo']]],
      usage: ['Status bar 44; header content starts below it.', 'Main: address and Toast Cash, 16 side margins, 38 tall. Filters scroll sideways: 12 inset, 8 gap, 40 tall.', 'Sub: back on the left, 12 side padding, 70 tall. The title stays centered in equal 76 slots and truncates to one line.', 'Modals close with ×, never back.'],
      specs: [['Main', 'address row 38 + filters 40, gap 16'], ['Sub', '70 tall, 12 padding'], ['Buttons', '38 circle, bg/bg-subtle (on photo: bg/bg-overlay-icon)']], notes: ['Set description says 38px buttons, the Header Button Stack says 36px.', 'Toast Cash pill radius 100 is unbound.'] },
    { id: 'filter-chip', name: 'Filter Chip', category: 'headers', node: '587:12856', usageNode: '698:39297', status: 'implemented', impl: 'live', scenes: ['browse'],
      purpose: 'A selectable filter, with or without an icon.', aliases: ['chip', 'pill', 'tag', 'filter', 'pebble'],
      controls: [['selected', 'Selected', ['off', 'on']], ['icon', 'Icon', ['yes', 'no']]],
      usage: ['Exposes its pressed state to assistive technology.', 'Unselected chips are white with no border, so they need a tinted surface behind them.'],
      specs: [['Height', '32'], ['Radius', '32 (unbound)'], ['Selected', 'bg/bg-action, text-default-inverse'], ['Label', 'TL/Subtext/Semi']], notes: ['Home filters use the 40px “pebble” inside App Header, not this chip.'] },
    { id: 'segmented-control', name: 'Segmented Control', category: 'headers', node: '587:29686', usageNode: '698:39297', status: 'implemented', impl: 'live', scenes: ['checkout'],
      purpose: 'Switch between a few mutually exclusive views, such as Delivery and Pickup.', aliases: ['segment', 'tabs', 'toggle group', 'delivery pickup', 'switch'],
      controls: [['count', 'Options', ['2', '3']]],
      usage: ['A radio group: arrow keys move the selection.', 'Use for two to three short options.'],
      specs: [['Height', '40'], ['Container', 'surface/surface-secondary, radius 60'], ['Active', 'bg/bg-action, text-default-inverse']], notes: ['Shown with 3 segments but described elsewhere as a two-option control. The Cheers checkout frame has a placeholder third label (“Segment”); the flow uses Delivery / Pickup.'] },
    { id: 'bottom-nav', name: 'BottomNav', category: 'headers', node: '628:10524', usageNode: '698:39297', status: 'implemented', impl: 'live', scenes: ['browse'],
      purpose: 'The floating Toast Local tab bar with a separate search button.', aliases: ['tab bar', 'bottom navigation', 'tabs', 'nav'],
      controls: [['active', 'Active tab', ['home', 'offers', 'rewards', 'wallet', 'you']]],
      usage: ['Floats over content; content scrolls beneath it.', 'Selected tab: 5% ink tint with brand icon and label.'],
      specs: [['Height', '82 (pill 56 + 20 below)'], ['Pill', '289×56, white 90% + blur'], ['Tab', '56×48'], ['Selected', 'brand/brand-default']],
      notes: ['The selected label is 10px brand/brand-default (#FF4C00) on white, about 3:1 contrast: below WCAG AA for text. Reported, not changed.', 'Pill fill, blur, shadow and the 10px label are unbound values.'] },
    /* Cards */
    { id: 'content-card', name: 'Content Card', category: 'cards', node: '623:1492', usageNode: '698:39325', status: 'implemented', impl: 'live', scenes: ['browse'],
      purpose: 'The Home feed card: photo, name, rating, distance and time.', aliases: ['card', 'restaurant card', 'feed card', 'carousel card', 'see all'],
      controls: [['fav', 'Favorite', ['off', 'on']], ['promo', 'Promo', ['off', 'on']]],
      usage: ['Scrolls horizontally with the next card peeking past the edge.', '236px card · 236×180 photo, radius 20.', 'Long names truncate to one line.'],
      specs: [['Photo', '236×180, radius 20, cover'], ['Name', 'TL/Subtext/Semi'], ['Meta', 'TL/Subtext/Regular, text/text-secondary'], ['Heart', '24, icon/icon-default-inverse']], notes: ['Card gap: annotation text says 8px, the layer name says 12px. The Cheers Home frame measures 8, which the code uses.', 'The heart has no colored selected state in Figma; selected = filled glyph.'] },
    { id: 'rx-card-lg', name: 'Rx Card Lg', category: 'cards', node: '587:99789', usageNode: '698:39325', status: 'implemented', impl: 'live', scenes: ['browse'],
      purpose: 'A large restaurant card for feeds, with fulfillment and promo lines.', aliases: ['restaurant card', 'large card', 'feed card'],
      controls: [['availability', 'Availability', ['yes', 'no']], ['fav', 'Favorite', ['off', 'on']]],
      usage: ['Cards stack in a single column at the 16px margin with 24px between cards.', 'Metadata stays to three short lines.'],
      specs: [['Image', '160 tall, radius 12, cover'], ['Unavailable', 'bg/bg-overlay-card scrim + white message'], ['Heart', '36 chip, bg/bg-overlay-icon']], notes: ['Measured image is 326×160 (2.04:1); the usage note says 1.41:1.', 'Restaurant name color is hardcoded 37,37,37 (text-default value).'] },
    { id: 'favorites-card', name: 'Favorites Card', category: 'cards', node: '587:100858', usageNode: '698:39325', status: 'implemented', impl: 'live', scenes: [],
      purpose: 'A prompt row of favorite restaurants, or an invitation to add the first one.', aliases: ['favorites', 'faves', 'saved restaurants'],
      controls: [['state', 'State', ['faves added', 'new user']]],
      usage: ['Empty state invites the first favorite instead of showing a blank carousel.'], specs: [['Logo', '62 circle'], ['Caption', 'TL/Label/Regular']], notes: ['Logo-to-restaurant mapping in the source images is not verified; logos are shown unnamed.'] },
    /* Lists */
    { id: 'list-item', name: 'List Item', category: 'lists', node: '587:3082', usageNode: '698:39326', status: 'implemented', impl: 'live', scenes: ['checkout'],
      purpose: 'A row for pages and sheets: leading icon, title and subtitle, trailing action.', aliases: ['row', 'list row', 'cell', 'menu row'],
      controls: [['style', 'Style', ['chevron', 'cta']]],
      usage: ['Rows share one anatomy: optional leading icon or control, title and subtitle, trailing action or amount aligned right.', 'Dividers separate rows, not groups.'],
      specs: [['Padding', '24 vertical, 16 sides'], ['Title', 'TL/Body/Semi'], ['Subtitle', 'TL/Subtext/Regular'], ['Divider', '1px border/border-subtle']], notes: [] },
    { id: 'modifiers', name: 'Modifiers', category: 'lists', node: '587:4723', usageNode: '698:39326', status: 'implemented', impl: 'live', scenes: ['item'],
      purpose: 'Required (radio) and optional (checkbox) choice groups on item detail.', aliases: ['modifier', 'options', 'add-ons', 'addons', 'customize', 'required', 'optional'],
      controls: [['type', 'Type', ['required', 'optional']]],
      usage: ['Radio = choose exactly 1; checkbox groups allow several.', 'Required / Optional badge on the group; upcharge right-aligned to the group edge.', 'A missing required choice is named in words at the group, not only in color.'],
      specs: [['Row', '48 tall'], ['Group title', 'TL/Body/Semi + TL/Subtext/Regular instruction'], ['Required badge', 'brand/brand-fill'], ['Upcharge', 'TL/Body/Regular']],
      notes: ['Badge text is hardcoded 11px SemiBold (no TL style); “required” is lowercase in Figma. The code shows both in caps, as in the Cheers item detail frame.', 'No sold-out row is defined in Lists; the disabled radio/checkbox and “Sold out” text come from the Selectors guidance.', 'The missing-choice message is an interpretation (no design exists).'] },
    { id: 'item-row', name: 'Item-row', category: 'lists', node: '626:644', usageNode: '698:39326', status: 'in-progress', impl: 'live', scenes: ['checkout'],
      purpose: 'A cart line: thumbnail, name, modifiers, price and an inline stepper.', aliases: ['cart item', 'cart row', 'line item', 'menu row'],
      statusNote: 'The section shows both “Implemented” and “Needs review”.',
      controls: [['qty', 'Quantity', ['1', '2']]],
      usage: ['Rows stack flush; the 1px border-subtle separates them. 16px side padding.', 'Inline stepper: at quantity 1 the minus becomes delete.'],
      specs: [['Thumb', '78, radius 16'], ['Name', 'TL/Subtext/Semi'], ['Modifiers', 'TL/Subtext/Regular, 2 lines'], ['Count', 'TL/Head 3/Medium']], notes: ['Description mentions a struck original price, but no strikethrough is set.'] },
    { id: 'order-total', name: 'Order Total', category: 'lists', node: '587:3242', usageNode: '698:39326', status: 'implemented', impl: 'live', scenes: ['checkout'],
      purpose: 'The cart summary: subtotal, tax, fees, tip and total.', aliases: ['totals', 'summary', 'receipt', 'subtotal', 'price breakdown'],
      controls: [['delivery', 'Delivery fee', ['on', 'off']]],
      usage: ['Amounts right-align in one column.', 'Savings rows use status/status-success.', 'Total uses TL/Head 3/Medium.'],
      specs: [['Rows', 'TL/Body/Regular, gap 4'], ['Total', 'TL/Head 3/Medium'], ['Padding', '24 sides']], notes: ['Figma labels the row “Taxes & Fees”; the Cheers checkout frame shows “Tax” and “Delivery fee” separately, which the flow follows.'] },
    /* Overlays */
    { id: 'sheet', name: 'Sheet', category: 'overlays', node: '587:119936', usageNode: '698:39327', status: 'implemented', impl: 'live', scenes: ['item', 'checkout'],
      purpose: 'A bottom sheet that rises over a 40% scrim and hugs its content.', aliases: ['bottom sheet', 'drawer', 'modal sheet', 'action sheet', 'sheet'],
      controls: [['open', 'Open', ['closed', 'open']]],
      usage: ['Rises from the bottom over a 40% scrim (bg/bg-overlay-card) and hugs its content.', 'The grabber and close button both dismiss; tap outside dismisses non-critical sheets.', '24px inset · Primary above Secondary.'],
      specs: [['Radius', '16 (top)'], ['Grabber', '36×3, border/border-default'], ['Close', '36 circle, bg/bg-subtle'], ['Title', 'TL/Head 1/Medium'], ['Scrim', 'bg/bg-overlay-card']], notes: ['Max height and scroll are not specified; the code caps the sheet below the status bar and scrolls its body.'] },
    { id: 'centered-modal', name: 'Centered Modal', category: 'overlays', node: '587:118396', usageNode: '698:39327', status: 'implemented', impl: 'live', scenes: ['checkout'],
      purpose: 'An interrupting dialog for blocking problems, with one clear action.', aliases: ['modal', 'dialog', 'alert', 'popup', 'alert dialog'],
      controls: [['secondary', 'Secondary CTA', ['off', 'on']]],
      usage: ['Interrupt only for blocking problems and carry one clear action.', '311px wide, radius 16, elevation-3; primary above secondary.'],
      specs: [['Width', '311'], ['Headline', 'TL/Head 1/Medium'], ['Body', 'TL/Body/Regular'], ['Effect', 'TL/Elevation/elevation-3']], notes: ['Body text color is hardcoded 71,71,71; the code uses text/text-secondary.', 'Dismissal is not documented; the code closes on its actions and on Escape.'] },
    { id: 'snackbar', name: 'Snackbar', category: 'overlays', node: '587:109135', usageNode: '698:39327', status: 'implemented', impl: 'live', scenes: ['browse', 'checkout'],
      purpose: 'A nonblocking confirmation or warning near the bottom of the screen.', aliases: ['toast', 'toast message', 'notification', 'banner', 'alert'],
      controls: [['style', 'Style', ['default', 'error']]],
      usage: ['Confirms or warns without blocking, 16px above the bottom safe area, 16px margins.', 'Error: brand-secondary fill, icon and the fix in words; keep it until dismissed or retried.'],
      specs: [['Radius', '12'], ['Default fill', 'bg/bg-action'], ['Error fill', 'brand/brand-secondary'], ['Effect', 'TL/Elevation/elevation-3'], ['Action', 'TL/Body/Link']], notes: ['Default fill is bound to icon/icon-default in Figma (same value); the code uses bg/bg-action.', 'No auto-dismiss duration is documented; the demo keeps a Default snackbar for 4 seconds.'] },
    { id: 'tooltip-prompt', name: 'Tooltip Prompt', category: 'overlays', node: '587:109225', usageNode: '698:39327', status: 'implemented', impl: 'live', scenes: [],
      purpose: 'A contextual prompt pointing at a control, with a dismiss button.', aliases: ['tooltip', 'coach mark', 'popover', 'hint'],
      controls: [['tri', 'Triangle', ['top', 'bottom']]],
      usage: ['No usage guidance exists in the section yet.'], specs: [['Fill', 'bg/bg-action'], ['Radius', '4'], ['Pointer', '60px from the left edge']], notes: ['Text colors are hardcoded white.'] },
    /* Push */
    { id: 'push', name: 'Push Notification', category: 'push', node: '588:19', usageNode: '603:2260', status: 'unclear', impl: 'live', scenes: [],
      purpose: 'An order or booking status notification delivered outside the app.', aliases: ['push', 'notification', 'lock screen', 'alert'],
      statusNote: 'The section shows “Implemented” and the page rail also shows “Needs review”.', controls: [],
      usage: ['Write the status first (“Your order is ready”), then the restaurant and the next step.', 'Title is one line; message is two lines max. Every notification deep-links to the screen it describes.'],
      specs: [['Size', '377 wide, radius 24'], ['Title', '15/20 SemiBold (off scale)'], ['Fill', 'gray 70% + background blur (unbound)']], notes: ['A visual reference: iOS renders notifications natively.'] },
    /* Icons */
    { id: 'icons', name: 'Utility icons', category: 'icons', node: '767:41232', usageNode: '767:41232', status: 'in-progress', impl: 'live', scenes: ['browse', 'item', 'checkout'],
      purpose: 'The Toast Local utility icon set, exported from Figma and colored by icon roles.', aliases: ['icon', 'iconography', 'glyph', 'svg'],
      statusNote: 'The Icons page (698:39324) is marked in progress.', controls: [],
      usage: ['Icons take their color from the icon roles (icon/icon-default, icon-secondary, icon-default-inverse).', 'Default box is 24 (icon sizes/medium); 16 and 20 appear in chips and headers.'],
      specs: [['Sizes', '8 · 12 · 16 · 24 · 32 · 40 (icon sizes/*)']], notes: ['Only the icons used on this site are exported.'] }
  ];

  var FOUNDATIONS = [
    { id: 'color', name: 'Color', desc: 'Semantic roles for text, backgrounds, borders, icons, brand and status.', aliases: ['colour', 'palette', 'tokens', 'semantic', 'variables'], text: 'text-default surface bg-action border-focus border-tab-focus status-success status-error brand' },
    { id: 'typography', name: 'Typography', desc: 'Google Sans Flex in 25 TL text styles, from Display 1 to Label.', aliases: ['type', 'font', 'text styles', 'google sans flex', 'type scale'], text: 'display head body subtext label link caps login code' },
    { id: 'spacing', name: 'Spacing & shape', desc: 'The spacing scale, border widths and corner radii.', aliases: ['spacing', 'padding', 'radius', 'corners', 'layout', 'margins', 'shape'], text: 'padding spacing border radius capsule 16 24' },
    { id: 'elevation', name: 'Elevation', desc: 'Three elevation styles: hairline, raised, floating.', aliases: ['shadow', 'depth', 'elevation'], text: 'elevation-1 elevation-2 elevation-3' },
    { id: 'icons', name: 'Icons', desc: 'Utility icons exported from Figma, colored by icon roles.', aliases: ['iconography', 'glyph', 'svg'], text: 'icon sizes' },
    { id: 'imagery', name: 'Gradients & imagery', desc: 'TL gradients and how photography is cropped.', aliases: ['gradient', 'photo', 'photography', 'images', 'imagery'], text: 'local orange teal ai wallet white gradient fab cover crop' }
  ];
  var FLOWS = [
    { id: 'browse', name: 'Browse restaurants', desc: 'Toast Local Home: header, filters, photo carousels, favorites and loading.', aliases: ['home', 'discovery', 'restaurants', 'feed'], components: ['App Header', 'Filter', 'Content Card', 'Skeleton', 'BottomNav', 'Snackbar'] },
    { id: 'item', name: 'Customize an item', desc: 'Item detail sheet: required and optional modifiers, quantity and Add to cart.', aliases: ['item detail', 'menu item', 'modifiers', 'add to cart'], components: ['Sheet', 'Modifiers', 'Radio', 'Checkbox', 'Quantity Picker', 'Floating Footer', 'Button CTA'] },
    { id: 'checkout', name: 'Review checkout', desc: 'Cart editing, delivery or pickup, tip, validation and a recoverable payment error.', aliases: ['checkout', 'cart', 'payment', 'place order', 'decline', 'pay'], components: ['Item-row', 'Segmented Control', 'Tip Option', 'Order Total', 'Text Input', 'Centered Modal', 'Snackbar'] }
  ];

  var byId = {}; C.forEach(function (c) { byId[c.id] = c; });
  root.CHEERS_REG = { FILE: FILE, TL_FILE: TL_FILE, figma: figma, VERIFIED: VERIFIED, STATUS: STATUS, CATEGORIES: CATEGORIES, CATEGORY: CATEGORY, COMPONENTS: C, byId: byId, FOUNDATIONS: FOUNDATIONS, FLOWS: FLOWS,
    COMPOSITIONS: { home: '685:14136', item: '685:14151', checkout: '685:14156' },
    TL_REFS: { home: '4458:208626', homeStates: '4458:208623', cart: '4458:266588', cartManage: '4458:266454', checkout: '4458:268541', checkoutFlow: '4458:268123', decline: '4458:287822', errors: '4458:287693' } };
})(typeof window !== 'undefined' ? window : globalThis);
