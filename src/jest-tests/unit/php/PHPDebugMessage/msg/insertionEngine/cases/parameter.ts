import type { PhpInsertionCase } from './types';
import { withLog } from './withLog';

const register = `<?php
function register(string $email, array $users): array
{
    $email = strtolower(trim($email));
    $label = "Email: $email";

    $names = $users->map(function ($user) use ($email) {
        track($user);
        return $user->name;
    });
    return array_filter($names, function ($name) {
        if ($name === '') {
            return false;
        }
        track($name);
        return true;
    });
}`;

/** A parameter can get a new value: a use of it is logged where it is read. */
const parameterCases: PhpInsertionCase[] = [
  {
    name: 'a parameter selected in the signature is logged at the top of the body',
    code: register,
    line: 2,
    selectedVar: '$email',
    expected: withLog(
      register,
      4,
      '    var_dump("🚀 ~ register ~ \\$email:", $email);',
    ),
  },
  {
    name: 'a parameter given a new value is logged after the assignment',
    code: register,
    line: 4,
    selectedVar: '$email',
    expected: withLog(
      register,
      5,
      '    var_dump("🚀 ~ register ~ \\$email:", $email);',
    ),
  },
  {
    name: 'a parameter read in the body is logged where it is read',
    code: register,
    line: 5,
    selectedVar: '$email',
    expected: withLog(
      register,
      6,
      '    var_dump("🚀 ~ register ~ \\$email:", $email);',
    ),
  },
  {
    name: 'a parameter read in a return is logged before it',
    code: register,
    line: 9,
    selectedVar: '$user',
    expected: withLog(
      register,
      9,
      '        var_dump("🚀 ~ register ~ \\$user:", $user);',
    ),
  },
  {
    name: 'a closure parameter read inside a returned call stays in the closure',
    code: register,
    line: 15,
    selectedVar: '$name',
    expected: withLog(
      register,
      16,
      '        var_dump("🚀 ~ register ~ \\$name:", $name);',
    ),
  },
  {
    name: 'a closure parameter read in a condition stays in the closure',
    code: register,
    line: 12,
    selectedVar: '$name',
    expected: withLog(
      register,
      12,
      '        var_dump("🚀 ~ register ~ \\$name:", $name);',
    ),
  },
];

export default parameterCases;
