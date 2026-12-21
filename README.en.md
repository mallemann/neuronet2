🇩🇪 [Deutsch](README.md) | 🇬🇧 **English**

# NeuroNet2 1.0

![NeuroNet2: training and testing the network](TopIMG.jpg)

**A neural network learns arithmetic.** NeuroNet2 is the bigger sibling of
[NeuroNet](https://github.com/mallemann/NeuroNet): again two inputs and one output, but a hidden layer
with a selectable number of neurons (2, 4, 8 or 16). The network learns one of the four **basic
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

**Read the code:** The whole network is in [`assets/netz.js`](assets/netz.js), about 150 lines of
JavaScript without libraries. `skalierung()` (scaling) holds the logarithm trick, `berechne()`
(compute) runs the forward pass, `trainiereEpoche()` (train epoch) is the learning. The app shows these
functions itself (page «Links und Erklärungen», section «Der Code»). The user interface is in German.

## Features

- Four operations, 2 to 16 hidden neurons, 1 to 5,000 epochs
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

Backpropagation after each example, learning rate 0.02, tanh in the hidden layer, linear output.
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
| `web.config` | Access protection for IIS |

No configuration, no data, no login, no third-party libraries. PHP only serves the pages,
**training runs in the browser** and puts no load on the server.

## Operation

Any web server with PHP 8 will do. For maintenance, rename `_app_offline.htm` to `app_offline.htm`.

## License

[MIT](LICENSE)

## Testing locally

In the project folder:

```
php -S localhost:8177
```
