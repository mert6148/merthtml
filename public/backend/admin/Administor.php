<?php

namespace App\Backend;

use App\Models\Administor as AdministorModel;
use Illuminate\Support\Facades\Hash;

class Administor
{
    public function createAdministor($data)
    {
        $administor = new AdministorModel();
        $administor->name = $data['name'];
        $administor->email = $data['email'];
        $administor->password = Hash::make($data['password']);
        $administor->save();

        return $administor;
    }

    public function getAdministorByEmail($email)
    {
        $tableName = (new AdministorModel())->getTable();
        return AdministorModel::where('email', $email)->first();
    }

    public function getAdministorById($id)
    {
        $tableName = (new AdministorModel())->getTable();
        return AdministorModel::find($id);
    }
}
