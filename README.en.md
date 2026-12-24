🇩🇪 [Deutsch](README.md) | 🇬🇧 **English**

# NeuroNet2 1.1

![NeuroNet2: training and testing the network](TopIMG.jpg)

**A neural network learns arithmetic.** NeuroNet2 is the bigger sibling of
[NeuroNet](https://github.com/mallemann/NeuroNet): again two inputs and one output, but with a
selectable structure: one or two hidden layers with 2, 4, 6 or 8 neurons each. The network learns one of the four **basic
arithmetic operations** for all 10,000 pairs of numbers from 1 to 100. You can watch the weights, the
error map and the error curve change during training, and follow every step of the calculation.

**The lesson:** The network learns addition and subtraction quickly and almost perfectly. It struggles with
multiplication and division, even with more neurons and more training. A switch lets the network
work with the **logarithms** of the numbers: A × B becomes log A + log B, and the same network
suddenly learns the task almost perfectly. Preparing the data well often matters more than a bigger
network.

| Multiplication, 8 neurons, 1,000 epochs | Within 1 % | Mean deviation |
|---|---|---|
| normal | about 70 % | about 6 % |
| logarithmic | over 90 % | about 0.4 % |

**What about a second layer?** It can combine the curves of the first layer once more. This clearly helps
with division, helps with multiplication only when there are more neurons, and does nothing for addition.
The logarithm achieves more than any second layer:

| Mean deviation after 1,000 epochs | 8 (33 parameters) | 4 + 4 (37) | 8 + 8 (105) |
|---|---|---|---|
| Division, normal | about 35 % | about 13 % | about 8 % |
| Division, logarithmic | about 0.1 % | about 0.1 % | about 0.1 % |

**Read the code:** The whole network is in [`assets/netz.js`](assets/netz.js), about 170 lines of
JavaScript without libraries. `skalierung()` (scaling) holds the logarithm trick, `berechne()`
(compute) runs the forward pass, `trainiereEpoche()` (train epoch) is the learning. The app shows these
functions itself (page «Links und Erklärungen», section «Der Code»). The user interface is in German.

Online: https://masdrive.ch/neuronet2/

## Features

- Four operations, 1 or 2 hidden layers with 2 to 8 neurons each, 1 to 5,000 epochs
- «Logarithmic» switch for multiplication and division, with an explanation of what it does
- Live network diagram during training: colour and thickness of each connection show the weight
- Error map: deviation for each of the 10,000 pairs, live during training
- Key figures: hits (correct when rounded), within 1 %, mean deviation, worst case
- Error curve (logarithmic scale), training can be cancelled at any time
- Test with your own numbers, with the full calculation from scaling to result
- Comparison table of all training runs since the page was loaded
- Explanation page: scaling, the logarithm trick, tanh, calculation steps and the network code,
  read directly from `netz.js`

## Learning method

Backpropagation after each example, learning rate 0.02, tanh in the hidden layers, linear output.
Weights and biases start with random numbers between −1 and 1. One epoch is a pass through all
10,000 pairs in random order. Inputs and results are scaled to values around −1 to 1 (for example
A / 100 and A · B / 10,000), with logarithms to log₁₀ A / 2 and log₁₀(A · B) / 4.

## Files

| File | Content |
|---|---|
| `index.php` | The page |
| `erklaerungen.php` | Links and explanations |
| `includes/start.php` | Maintenance mode, page header and footer |
| `assets/netz.js` | The neural network: scaling, computing, training, evaluating |
| `assets/training.js` | Training in the background (web worker) |
| `assets/app.js` | User interface, network diagram, error map, error curve and comparison |
| `assets/app.css` | Styling |
| `assets/icons/`, `manifest.webmanifest` | Home screen icon (iPhone/Android) |
| `web.config` | Access protection for IIS |

No configuration, no data, no login, no third-party libraries. PHP only serves the pages,
**training runs in the browser** and puts no load on the server.

## Operation

Any web server with PHP 8 will do. For maintenance, rename `_app_offline.htm` to `app_offline.htm`.
The visitor statistics (`tracker.js` in `includes/start.php`) belong to masdrive.ch; if you run the app
yourself, remove that line.

## License

[MIT](LICENSE)

## Testing locally

In the project folder:

```
php -S localhost:8177
```
